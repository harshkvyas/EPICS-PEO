(() => {
  const margin = 48;
  const width = 612;
  const height = 792;

  function pdfText(value) {
    return value.replace(/\s+/g, ' ').replace(/✓/g, '').replace(/→/g, ' to ')
      .replace(/[^\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]/gu, '').trim();
  }

  function reportFor(button) {
    const bridge = button.closest('.bridge-game');
    if (bridge) {
      const status = bridge.querySelector('.crossing-status');
      const outcome = status.classList.contains('success') ? 'Crossing successful' : 'Crossing needs another try';
      return {
        title: 'Bridge test result', label: 'ENGINEERING ACTIVITY', filename: 'bridge-test',
        blocks: [['h2', outcome], ['p', status.textContent],
          ['p', bridge.querySelector('.result-actions p')?.textContent || ''],
          ['p', bridge.querySelector('.attempt-count')?.textContent || '']],
      };
    }

    const result = button.closest('.explorer-shell, .quiz-wrap, .mission-finish');
    if (!result) return null;
    const title = result.querySelector('h1').textContent;
    const science = Boolean(result.querySelector('.reasoning-review'));
    const middle = result.matches('.explorer-shell');
    const game = result.matches('.mission-finish');
    const copy = result.cloneNode(true);
    copy.querySelectorAll('h1, button, .download-actions, .finish-actions, .reasoning-callout, .result-tag, .eyebrow, .sr-only, .explorer-rank, .finish-icon, summary, svg')
      .forEach(node => node.remove());
    const blocks = [];
    function walk(node) {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tag = node.localName;
      if (node.matches('.reasoning-review > li')) {
        blocks.push(['review', node.querySelector('strong').textContent + ' | ' + node.querySelector('span').textContent]);
        node.querySelectorAll('p').forEach(walk);
        return;
      }
      if (node.matches('h2,h3,p,dt,dd,small,strong,li:not(:has(*))')) {
        const content = node.cloneNode(true);
        content.querySelectorAll('.answer-evidence').forEach(item => {
          item.prepend(' ');
          item.querySelector('strong')?.prepend(' Answer: ');
        });
        blocks.push([tag, content.textContent]);
        return;
      }
      [...node.children].forEach(walk);
    }
    walk(copy);
    if (!science && !game && !result.querySelector(".pathway-results, .explorer-results")) {
      blocks.push(['dt', 'Purdue engineering majors'], ['p', 'https://www.purdue.edu/futureengineers/engineeringmajors/']);
    }
    return {
      title, blocks,
      label: science ? 'HIGH SCHOOL / SCIENCE PRACTICE' : middle ? 'MIDDLE SCHOOL / INTEREST QUIZ' : game ? 'ELEMENTARY / LEVEL COMPLETE' : 'HIGH SCHOOL / INTEREST QUIZ',
      filename: science ? 'science-practice' : middle ? 'middle-school-interests' : game ? 'game-result' : 'high-school-interests',
    };
  }

  function wrap(text, font, size) {
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && font.widthOfTextAtSize(next, size) > width - margin * 2) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  async function makePdf(report) {
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const pdf = await PDFDocument.create();
    pdf.setTitle('Engineer Quest | ' + report.title);
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const ink = rgb(0, 0, 0);
    const gray = rgb(85/255, 89/255, 96/255);
    const gold = rgb(207/255, 185/255, 145/255);
    let page, y;

    function line(text, font, size, color = ink) {
      page.drawText(text, { x: margin, y, font, size, color });
    }
    function newPage() {
      page = pdf.addPage([width, height]);
      page.drawRectangle({ x: 0, y: height - 9, width, height: 9, color: gold });
      y = height - 54;
      line('ENGINEER QUEST  /  ' + report.label, bold, 10, gray);
      y -= 35;
      for (const text of wrap(pdfText(report.title), bold, 26)) {
        line(text, bold, 26);
        y -= 31;
      }
      y -= 12;
    }

    newPage();
    report.blocks.forEach(([tag, value]) => {
      const heading = tag === 'h2' || tag === 'h3';
      const label = tag === 'dt' || tag === 'strong';
      const review = tag === 'review';
      const font = heading || label || review ? bold : regular;
      const size = heading ? 17 : review ? 12 : 11;
      const leading = size + 4;
      const text = pdfText(value);
      if (!text) return;
      const lines = wrap(tag === 'li' ? '• ' + text : text, font, size);
      const spacing = heading ? 12 : label || review ? 6 : 0;
      if (y - spacing - lines.length * leading < (heading || label || review ? 94 : 64)) newPage();
      y -= spacing;
      for (const text of lines) {
        if (y < 64) newPage();
        line(text, font, size);
        y -= leading;
      }
      y -= label || review ? 2 : 7;
    });

    const pages = pdf.getPages();
    pages.forEach((item, index) => {
      item.drawLine({ start: {x: margin, y: 46}, end: {x: width - margin, y: 46}, thickness: 1, color: gold });
      item.drawText('Created on your device  •  Engineer Quest', { x: margin, y: 30, font: regular, size: 9, color: gray });
      item.drawText(`${index + 1} / ${pages.length}`, { x: width - margin - 26, y: 30, font: bold, size: 9, color: gray });
    });
    return pdf.save();
  }

  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-download-results]');
    if (!button) return;
    const report = reportFor(button);
    if (!report) return;
    button.disabled = true;
    try {
      const bytes = await makePdf(report);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'engineer-quest-' + report.filename + '.pdf';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      console.error('Could not create results PDF', error);
      window.alert('The PDF could not be created. Please try again.');
    } finally {
      button.disabled = false;
    }
  });
})();
