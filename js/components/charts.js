window.DTU_COMPONENTS = window.DTU_COMPONENTS || {};

window.DTU_COMPONENTS.charts = (function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderMindmap(mindmap) {
    const box = document.createElement('div');
    box.className = 'mindmap-box';

    const center = document.createElement('div');
    center.className = 'mindmap-center';
    center.textContent = mindmap.center;
    box.appendChild(center);

    const grid = document.createElement('div');
    grid.className = 'mindmap-branches';

    mindmap.branches.forEach(branch => {
      const node = document.createElement('div');
      node.className = 'mindmap-node';

      const title = document.createElement('div');
      title.className = 'mindmap-node-title';
      title.textContent = branch.title;
      node.appendChild(title);

      const ul = document.createElement('ul');
      branch.items.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item;
        ul.appendChild(li);
      });
      node.appendChild(ul);
      grid.appendChild(node);
    });

    box.appendChild(grid);
    return box;
  }

  /**
   * Renders an accessible SVG grouped bar chart for Unit 4 Eating Habits (2020 vs 2025).
   */
  function renderEatingHabitsChart(chartData) {
    const wrap = document.createElement('div');
    wrap.className = 'mindmap-box';

    const heading = document.createElement('div');
    heading.style.fontWeight = '700';
    heading.style.marginBottom = '0.75rem';
    heading.textContent = chartData.title;
    wrap.appendChild(heading);

    // Legend
    const legend = document.createElement('div');
    legend.style.display = 'flex';
    legend.style.gap = '1rem';
    legend.style.flexWrap = 'wrap';
    legend.style.marginBottom = '0.75rem';
    legend.style.fontSize = '0.85rem';
    chartData.series.forEach(s => {
      const item = document.createElement('span');
      item.style.display = 'inline-flex';
      item.style.alignItems = 'center';
      item.style.gap = '6px';
      item.innerHTML = `<span style="width:12px;height:12px;border-radius:2px;background:${escapeHtml(s.color)};display:inline-block;"></span>${escapeHtml(s.name)}`;
      legend.appendChild(item);
    });
    wrap.appendChild(legend);

    // Responsive SVG Bar Chart (2020 group vs 2025 group)
    const svgWidth = 560;
    const svgHeight = 240;
    const chartBottom = 200;
    const maxVal = 70;
    const scale = 150 / maxVal;

    const groups = [
      { year: '2020', xStart: 95, key: 'y2020' },
      { year: '2025', xStart: 325, key: 'y2025' }
    ];

    let barsSvg = '';
    // Grid lines
    [0, 20, 40, 60].forEach(val => {
      const y = chartBottom - val * scale;
      barsSvg += `<line x1="48" y1="${y}" x2="530" y2="${y}" stroke="#dedad0" stroke-dasharray="3 3" />`;
      barsSvg += `<text x="40" y="${y + 4}" text-anchor="end" font-size="11" fill="#6b7684">${val}%</text>`;
    });

    groups.forEach(g => {
      chartData.series.forEach((s, idx) => {
        const val = s[g.key];
        const barH = val * scale;
        const barX = g.xStart + idx * 46;
        const barY = chartBottom - barH;
        barsSvg += `
          <rect x="${barX}" y="${barY}" width="38" height="${barH}" rx="3" fill="${s.color}" />
          <text x="${barX + 19}" y="${barY - 6}" text-anchor="middle" font-size="12" font-weight="700" fill="#172026">${val}%</text>
        `;
      });
      barsSvg += `<text x="${g.xStart + 65}" y="${chartBottom + 22}" text-anchor="middle" font-size="13" font-weight="700" fill="#172026">${g.year}</text>`;
    });

    const svgContainer = document.createElement('div');
    svgContainer.style.overflowX = 'auto';
    svgContainer.innerHTML = `
      <svg viewBox="0 0 ${svgWidth} ${svgHeight}" width="100%" style="max-width:${svgWidth}px;display:block;margin:0 auto;" role="img" aria-label="Biểu đồ thay đổi thói quen ăn uống năm 2020 và 2025">
        <title>${escapeHtml(chartData.title)}</title>
        <desc>2020: Fast food 30%, Traditional food 55%, Processed food 15%. 2025: Fast food 60%, Traditional food 20%, Processed food 20%.</desc>
        ${barsSvg}
      </svg>
    `;
    wrap.appendChild(svgContainer);

    if (chartData.note) {
      const note = document.createElement('div');
      note.className = 'notice notice-amber';
      note.style.marginTop = '0.75rem';
      note.style.marginBottom = '0';
      note.textContent = chartData.note;
      wrap.appendChild(note);
    }

    return wrap;
  }

  return {
    renderMindmap,
    renderEatingHabitsChart
  };
})();
