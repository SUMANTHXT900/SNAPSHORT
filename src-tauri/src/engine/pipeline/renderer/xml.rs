use crate::engine::models::scp_document::ScpDocument;
use std::fs::File;
use std::io::{self, Read, Write};
use std::path::Path;

fn write_xml_escaped(writer: &mut dyn Write, s: &str) -> io::Result<()> {
    let mut last = 0;
    for (idx, ch) in s.char_indices() {
        let escaped = match ch {
            '&' => "&amp;",
            '<' => "&lt;",
            '>' => "&gt;",
            '"' => "&quot;",
            '\'' => "&apos;",
            _ => continue,
        };
        if idx > last {
            writer.write_all(&s.as_bytes()[last..idx])?;
        }
        writer.write_all(escaped.as_bytes())?;
        last = idx + ch.len_utf8();
    }
    if last < s.len() {
        writer.write_all(&s.as_bytes()[last..])?;
    }
    Ok(())
}

fn write_cdata_body(writer: &mut dyn Write, s: &str) -> io::Result<()> {
    if !s.contains("]]>") {
        return writer.write_all(s.as_bytes());
    }
    let mut rest = s;
    while let Some(pos) = rest.find("]]>") {
        writer.write_all(&rest.as_bytes()[..pos])?;
        writer.write_all(b"]]]]><![CDATA[>")?;
        rest = &rest[pos + 3..];
    }
    writer.write_all(rest.as_bytes())
}

pub fn render_xml(doc: &ScpDocument, part_index: usize, writer: &mut dyn Write) -> io::Result<()> {
    let part = doc
        .parts
        .get(part_index)
        .ok_or_else(|| io::Error::new(io::ErrorKind::InvalidInput, "Invalid part index"))?;

    writer.write_all(b"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")?;
    writer.write_all(b"<snapshort project=\"")?;
    write_xml_escaped(writer, &doc.metadata.project_name)?;
    write!(
        writer,
        "\" package=\"{}\" total=\"{}\">\n",
        part.package_number, part.total_packages
    )?;

    writer.write_all(b"  <metadata>\n    <generated>")?;
    write_xml_escaped(writer, &doc.metadata.generation_time)?;
    writer.write_all(b"</generated>\n    <mode>")?;
    write_xml_escaped(writer, &doc.metadata.snapshot_mode)?;
    writer.write_all(b"</mode>\n    <format>")?;
    write_xml_escaped(writer, &doc.metadata.output_format)?;
    writer.write_all(b"</format>\n  </metadata>\n")?;

    writer.write_all(b"  <instructions>")?;
    write_xml_escaped(writer, &doc.llm_instructions)?;
    writer.write_all(b"</instructions>\n")?;

    writer.write_all(b"  <tree><![CDATA[\n")?;
    write_cdata_body(writer, &doc.tree)?;
    writer.write_all(b"\n]]></tree>\n")?;
    writer.write_all(b"  <files>\n")?;

    let root_dir = Path::new(&doc.metadata.root_directory);
    let mut scratch = Vec::with_capacity(64 * 1024);

    for b in &part.files {
        writer.write_all(b"  <file>\n    <name>")?;
        write_xml_escaped(writer, &b.name)?;
        writer.write_all(b"</name>\n    <path>")?;
        write_xml_escaped(writer, &b.path)?;
        writer.write_all(b"</path>\n    <language>")?;
        write_xml_escaped(writer, &b.language)?;
        write!(
            writer,
            "</language>\n    <lines>{}</lines>\n    <size>{}</size>\n    <content><![CDATA[",
            b.line_count, b.size_bytes
        )?;

        let file_path = root_dir.join(&b.path);
        if let Ok(mut file) = File::open(&file_path) {
            scratch.clear();
            if file.read_to_end(&mut scratch).is_ok() {
                let text = String::from_utf8_lossy(&scratch);
                write_cdata_body(writer, &text)?;
            }
        } else {
            writer.write_all(b"/* Error: Could not read file contents */")?;
        }

        writer.write_all(b"]]></content>\n  </file>\n")?;
    }

    writer.write_all(b"  </files>\n")?;

    write!(
        writer,
        "  <statistics files_included=\"{}\" estimated_tokens=\"{}\" estimated_lines=\"{}\" size_bytes=\"{}\" />\n",
        doc.statistics.files_included,
        doc.statistics.estimated_tokens,
        doc.statistics.estimated_lines,
        doc.statistics.package_size_bytes,
    )?;

    writer.write_all(b"</snapshort>\n")?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn escapes_xml_special_chars_and_cdata_end() {
        let mut out = Vec::new();
        write_xml_escaped(&mut out, "a & b <c> \"d\" 'e'").unwrap();
        assert_eq!(
            String::from_utf8(out).unwrap(),
            "a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;"
        );

        let mut cdata = Vec::new();
        write_cdata_body(&mut cdata, "before]]>after").unwrap();
        assert_eq!(
            String::from_utf8(cdata).unwrap(),
            "before]]]]><![CDATA[>after"
        );
    }
}
