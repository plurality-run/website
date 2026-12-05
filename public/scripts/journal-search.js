const filter = document.querySelector('[data-journal-filter]');
if (filter) {
  const input = filter.querySelector('input');
  const count = filter.querySelector('[data-journal-count]');
  const empty = document.querySelector('[data-journal-empty]');
  const entries = Array.from(document.querySelectorAll('[data-journal-result]'), (row) => ({
    row,
    text: row.textContent.toLowerCase(),
  }));

  function update() {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const { row, text } of entries) {
      const match = words.every((word) => text.includes(word));
      row.hidden = !match;
      if (match) matches++;
    }
    count.textContent = `${matches} ${matches === 1 ? 'journal' : 'journals'}`;
    empty.hidden = matches > 0;
  }

  input.addEventListener('input', update);
  update();
  filter.hidden = false;
}
