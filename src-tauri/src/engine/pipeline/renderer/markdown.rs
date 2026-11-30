use crate::engine::models::scp_document::ScpDocument;
use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom, Write};
use std::path::Path;

const SINGLE_PASS_LIMIT_BYTES: u64 = 2 * 1024 * 1024;
const STREAM_BUF_SIZE: usize = 128 * 1024;

fn max_backtick_run(bytes: &[u8]) -> usize {
    let mut max_backticks = 0;
    let mut current = 0;
    for &byte in bytes {
        if byte == b'`' {
            current += 1;
            if current > max_backticks {
                max_backticks = current;
            }
        } else {
            current = 0;
        }
    }
    max_backticks
}

pub fn render_markdown(
    doc: &ScpDocument,
    part_index: usize,
    writer: &mut dyn Write,
) -> io::Result<()> {
    let part = doc
        .parts
        .get(part_index)
        .ok_or_else(|| io::Error::new(io::ErrorKind::InvalidInput, "Invalid part index"))?;

    let package_label = if part.total_packages > 1 {
        format!("Package {} of {}", part.package_number, part.total_packages)
    } else {
        String::from("Package")
    };

    write!(
        writer,
        "# Snapshort Context Package — {}\n\n**Generated:** {}\n**Snapshot Mode:** {}\n**Format:** {}\n**{}**\n\n> {}\n\n---\n\n",
        doc.metadata.project_name,
        doc.metadata.generation_time,
        doc.metadata.snapshot_mode,
        doc.metadata.output_format,
        package_label,
        doc.llm_instructions
    )?;

    write!(
        writer,
        "## Project Overview\n\n- **Languages:** {}\n- **Total Files:** {}\n- **Total Directories:** {}\n- **Packages:** {}\n\n",
        doc.overview.languages.join(", "),
        doc.overview.total_files,
        doc.overview.total_directories,
        doc.overview.package_count
    )?;

    write!(
        writer,
        "## Project Tree\n\n```\n{}\n```\n\n---\n\n",
        doc.tree
    )?;

    write!(writer, "## File Contents\n\n")?;

    let root_dir = Path::new(&doc.metadata.root_directory);
    let mut scratch = Vec::with_capacity(64 * 1024);
    let mut stream_buf = vec![0u8; STREAM_BUF_SIZE];

    for b in &part.files {
        write!(
            writer,
            "### {}\n\n- Path: `{}`\n- Language: {}\n- Lines: {}\n- Size: {} bytes\n\n",
            b.name, b.path, b.language, b.line_count, b.size_bytes
        )?;

        let file_path = root_dir.join(&b.path);
        if let Ok(mut file) = File::open(&file_path) {
            let lang_tag = b.language.to_lowercase();
            if b.size_bytes <= SINGLE_PASS_LIMIT_BYTES {
                scratch.clear();
                file.read_to_end(&mut scratch)?;
                let fence_len = std::cmp::max(3, max_backtick_run(&scratch) + 1);
                let fence = "`".repeat(fence_len);

                write!(writer, "{} {}\n", fence, lang_tag)?;
                writer.write_all(&scratch)?;
                write!(writer, "\n{}\n\n", fence)?;
            } else {
                // Large file fallback: two-pass streaming to avoid high memory usage.
                let mut max_backticks = 0;
                let mut current_backticks = 0;
                while let Ok(n) = file.read(&mut stream_buf) {
                    if n == 0 {
                        break;
                    }
                    for &byte in &stream_buf[..n] {
                        if byte == b'`' {
                            current_backticks += 1;
                            if current_backticks > max_backticks {
                                max_backticks = current_backticks;
                            }
                        } else {
                            current_backticks = 0;
                        }
                    }
                }

                let fence_len = std::cmp::max(3, max_backticks + 1);
                let fence = "`".repeat(fence_len);

                write!(writer, "{} {}\n", fence, lang_tag)?;
                file.seek(SeekFrom::Start(0))?;
                while let Ok(n) = file.read(&mut stream_buf) {
                    if n == 0 {
                        break;
                    }
                    writer.write_all(&stream_buf[..n])?;
                }
                write!(writer, "\n{}\n\n", fence)?;
            }
        } else {
            write!(
                writer,
                "```{} \n/* Error: Could not read file contents */\n```\n\n",
                b.language.to_lowercase()
            )?;
        }
    }

    write!(writer, "---\n\n## Package Statistics\n\n")?;
    write!(
        writer,
        "- Files Included: {}\n",
        doc.statistics.files_included
    )?;
    write!(writer, "- ~Tokens: {}\n", doc.statistics.estimated_tokens)?;
    write!(writer, "- ~Lines: {}\n", doc.statistics.estimated_lines)?;
    write!(
        writer,
        "- ~Size: {} bytes\n",
        doc.statistics.package_size_bytes
    )?;

    Ok(())
}
