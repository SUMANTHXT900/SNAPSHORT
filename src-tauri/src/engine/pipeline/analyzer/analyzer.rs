use crate::engine::models::analyzed_project::{AnalyzedFile, AnalyzedProject, ProjectStatistics};
use crate::engine::models::raw_project::RawProject;
use rayon::prelude::*;
use std::collections::{BTreeSet, HashSet};
use std::path::Path;
use tracing::{debug, info};

use super::analysis::language::detect_language;

/// Configuration for the Analyzer pass.
#[derive(Debug, Clone, Default)]
pub struct AnalyzerConfig {
    /// If false (default), binary files are marked as not-included so they
    /// appear correctly in the stats and UI without counting toward the output.
    pub include_binary: bool,
    /// Persistent global ignores that act exactly like structural noise.
    pub global_excludes: Vec<String>,
    /// When true, computes BLAKE3 hashes for every text file (unused in v1 Full snapshots).
    pub compute_hashes: bool,
    /// When true, skips reading file contents for files that are ignored/excluded unless force-included.
    pub skip_excluded_reads: bool,
    /// Paths explicitly force-included by user override.
    pub force_included_paths: HashSet<String>,
    /// Paths explicitly excluded by user override.
    pub excluded_paths: HashSet<String>,
    pub cancel: Option<std::sync::Arc<std::sync::atomic::AtomicBool>>,
}

pub struct Analyzer {
    project: RawProject,
    config: AnalyzerConfig,
}

impl Analyzer {
    pub fn new(project: RawProject) -> Self {
        Self {
            project,
            config: AnalyzerConfig::default(),
        }
    }

    pub fn with_config(project: RawProject, config: AnalyzerConfig) -> Self {
        Self { project, config }
    }

    pub fn analyze(&self) -> AnalyzedProject {
        info!(
            "[Analyzer] Starting parallel analysis of {} files (include_binary={})",
            self.project.file_count, self.config.include_binary
        );

        let include_binary = self.config.include_binary;
        let compute_hashes = self.config.compute_hashes;
        let skip_excluded_reads = self.config.skip_excluded_reads;
        let global_exclude_set: HashSet<&str> = self
            .config
            .global_excludes
            .iter()
            .map(String::as_str)
            .collect();
        let global_exclude_suffixes: Vec<&str> = self
            .config
            .global_excludes
            .iter()
            .filter(|g| g.starts_with('.'))
            .map(String::as_str)
            .collect();

        let files: Vec<AnalyzedFile> = self
            .project
            .entries
            .par_iter()
            .filter(|e| !e.is_dir)
            .map(|e| {
                if let Some(ref cancel_token) = self.config.cancel {
                    if cancel_token.load(std::sync::atomic::Ordering::Relaxed) {
                        return AnalyzedFile {
                            path: e.path.clone(),
                            name: e.name.clone(),
                            language: "Cancelled".to_string(),
                            size_bytes: 0,
                            line_count: 0,
                            char_count: 0,
                            estimated_tokens: 0,
                            is_binary: false,
                            encoding: "utf-8".to_string(),
                            ignored: true,
                            included: false,
                            hash: None,
                        };
                    }
                }

                let full = Path::new(&self.project.root).join(&e.path);

                let mut is_noise = super::analysis::binary::is_structural_noise(&e.name);
                let mut is_bin = super::analysis::binary::is_known_binary_extension(&e.name);

                if !is_noise && !global_exclude_set.is_empty() {
                    if global_exclude_set.contains(e.name.as_str())
                        || global_exclude_suffixes
                            .iter()
                            .any(|suf| e.name.ends_with(suf))
                    {
                        is_noise = true;
                    } else if let Some(ext) = Path::new(&e.name).extension().and_then(|x| x.to_str())
                    {
                        if global_exclude_set.contains(ext) {
                            is_noise = true;
                        }
                    }
                }

                let is_forced = self.config.force_included_paths.contains(&e.path);
                let is_user_excluded = self.config.excluded_paths.contains(&e.path);
                let ignored = (e.ignored || is_noise) && !is_forced;
                let included = !is_user_excluded && !ignored && (!is_bin || include_binary);

                let mut line_count = 0;
                let mut char_count = 0;
                let mut est = 0;
                let mut encoding = "utf-8".to_string();
                let mut hash = None;
                let mut size_bytes = e.size_bytes;

                if size_bytes == 0 {
                    if let Ok(m) = std::fs::metadata(&full) {
                        size_bytes = m.len();
                    }
                }

                // During snapshot generation, skip reading/analyzing contents of files that won't be packaged.
                let should_read_contents =
                    !is_bin && size_bytes > 0 && (!skip_excluded_reads || included);

                if should_read_contents {
                    if let Ok(mut file) = std::fs::File::open(&full) {
                        use std::io::Read;
                        let mut buffer = [0u8; 64 * 1024];
                        let mut hasher = if compute_hashes {
                            Some(blake3::Hasher::new())
                        } else {
                            None
                        };
                        let mut first_chunk = true;
                        let mut last_byte = 0u8;

                        while let Ok(n) = file.read(&mut buffer) {
                            if n == 0 {
                                break;
                            }

                            if let Some(ref cancel_token) = self.config.cancel {
                                if cancel_token.load(std::sync::atomic::Ordering::Relaxed) {
                                    return AnalyzedFile {
                                        path: e.path.clone(),
                                        name: e.name.clone(),
                                        language: "Cancelled".to_string(),
                                        size_bytes: 0,
                                        line_count: 0,
                                        char_count: 0,
                                        estimated_tokens: 0,
                                        is_binary: false,
                                        encoding: "utf-8".to_string(),
                                        ignored: true,
                                        included: false,
                                        hash: None,
                                    };
                                }
                            }

                            let chunk = &buffer[..n];
                            if first_chunk {
                                first_chunk = false;
                                if super::analysis::binary::is_binary(chunk) {
                                    is_bin = true;
                                    break;
                                }
                                encoding = super::analysis::encoding::detect_encoding(chunk);
                            }

                            if let Some(ref mut h) = hasher {
                                h.update(chunk);
                            }

                            for &b in chunk {
                                if b == b'\n' {
                                    line_count += 1;
                                }
                                if (b & 0xC0) != 0x80 {
                                    char_count += 1;
                                }
                                last_byte = b;
                            }
                        }

                        if !is_bin {
                            hash = hasher.map(|h| h.finalize().to_hex().to_string());
                            est = (char_count as f64 / 4.0).ceil() as u64;
                            if char_count > 0 && last_byte != b'\n' {
                                line_count += 1;
                            }
                        }
                    }
                }

                let language = detect_language(&e.name);
                debug!(
                    "[Analyzer] {}: lang={}, lines={}, tokens={}, binary={}",
                    e.name, language, line_count, est, is_bin
                );

                // Re-evaluate inclusion in case content inspection revealed binary data
                let final_included = !is_user_excluded && !ignored && (!is_bin || include_binary);

                AnalyzedFile {
                    path: e.path.clone(),
                    name: e.name.clone(),
                    language,
                    size_bytes,
                    line_count,
                    char_count,
                    estimated_tokens: est,
                    is_binary: is_bin,
                    encoding,
                    ignored,
                    included: final_included,
                    hash,
                }
            })
            .collect();

        let mut languages: BTreeSet<String> = BTreeSet::new();
        let statistics = files
            .iter()
            .fold(ProjectStatistics::default(), |mut acc, f| {
                acc.total_files += 1;
                acc.total_size_bytes += f.size_bytes;
                // Only count tokens/lines for included files (excludes binary/ignored)
                if f.included {
                    acc.estimated_tokens += f.estimated_tokens;
                    acc.estimated_lines += f.line_count;
                }
                if f.is_binary {
                    acc.binary_files += 1;
                }
                if f.included {
                    acc.selected_files += 1;
                }
                if f.ignored {
                    acc.ignored_files += 1;
                }
                if f.line_count == 0 && !f.is_binary {
                    acc.empty_files += 1;
                }
                languages.insert(f.language.clone());
                acc
            });

        let statistics = ProjectStatistics {
            total_directories: self.project.dir_count,
            languages: languages.into_iter().collect(),
            ..statistics
        };

        info!(
            "[Analyzer] Done. total={}, selected={}, ignored={}, binary={}, tokens={}, langs={:?}",
            statistics.total_files,
            statistics.selected_files,
            statistics.ignored_files,
            statistics.binary_files,
            statistics.estimated_tokens,
            statistics.languages
        );

        AnalyzedProject {
            root: self.project.root.clone(),
            files,
            statistics,
        }
    }
}
