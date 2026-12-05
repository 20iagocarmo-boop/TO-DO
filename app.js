(() => {
  'use strict';

  const STORAGE_KEY = 'cosmic_notes_v1';

  const MONTHS_PT = [
    'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
    'jul', 'ago', 'set', 'out', 'nov', 'dez'
  ];

  // Elementos do DOM
  const btnNewNote = document.getElementById('btnNewNote');
  const searchInput = document.getElementById('searchInput');
  const notesList = document.getElementById('notesList');
  const noteModalEl = document.getElementById('noteModal');
  const noteModalLabel = document.getElementById('noteModalLabel');
  const noteForm = document.getElementById('noteForm');
  const noteIdInput = document.getElementById('noteId');
  const noteTitleInput = document.getElementById('noteTitle');
  const noteDateInput = document.getElementById('noteDate');
  const noteContentInput = document.getElementById('noteContent');

  const noteModal = new bootstrap.Modal(noteModalEl);

  let notes = loadNotes();

  function loadNotes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Erro ao carregar anotações do LocalStorage:', error);
      return [];
    }
  }

  function saveNotes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (error) {
      console.error('Erro ao salvar anotações no LocalStorage:', error);
    }
  }

  function getTodayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDatePT(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;

    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const day = parts[2];
    const monthName = MONTHS_PT[monthIndex] || parts[1];

    return `${day} ${monthName} ${year}`;
  }

  function escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function renderNotes() {
    const query = searchInput.value.trim().toLowerCase();

    const filtered = notes
      .filter((note) => {
        if (!query) return true;
        return (
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        if (a.date !== b.date) {
          return b.date.localeCompare(a.date);
        }
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });

    if (filtered.length === 0) {
      const emptyMessage = query
        ? 'Nenhuma anotação encontrada para essa pesquisa.'
        : 'Ainda não existem anotações.';
      notesList.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
      return;
    }

    notesList.innerHTML = filtered
      .map(
        (note) => `
          <article class="note-card" data-id="${escapeHTML(note.id)}">
            <div class="note-card-header">
              <h2 class="note-title">${escapeHTML(note.title)}</h2>
              <div class="note-actions">
                <button
                  type="button"
                  class="note-action-btn edit-btn"
                  data-action="edit"
                  data-id="${escapeHTML(note.id)}"
                  aria-label="Editar anotação"
                  title="Editar"
                >
                  <i class="fa-solid fa-pen" aria-hidden="true"></i>
                </button>
                <button
                  type="button"
                  class="note-action-btn delete-btn"
                  data-action="delete"
                  data-id="${escapeHTML(note.id)}"
                  aria-label="Excluir anotação"
                  title="Excluir"
                >
                  <i class="fa-regular fa-trash-can" aria-hidden="true"></i>
                </button>
              </div>
            </div>
            <div class="note-date">${escapeHTML(formatDatePT(note.date))}</div>
            <p class="note-content">${escapeHTML(note.content)}</p>
          </article>
        `
      )
      .join('');
  }

  function openNewModal() {
    noteIdInput.value = '';
    noteTitleInput.value = '';
    noteDateInput.value = getTodayISO();
    noteContentInput.value = '';
    noteModalLabel.textContent = 'Nova Anotação';
    noteModal.show();
  }

  function openEditModal(id) {
    const note = notes.find((item) => item.id === id);
    if (!note) return;

    noteIdInput.value = note.id;
    noteTitleInput.value = note.title;
    noteDateInput.value = note.date;
    noteContentInput.value = note.content;
    noteModalLabel.textContent = 'Editar Anotação';
    noteModal.show();
  }

  function deleteNote(id) {
    const note = notes.find((item) => item.id === id);
    if (!note) return;

    const confirmed = window.confirm(`Deseja excluir a anotação "${note.title}"?`);
    if (!confirmed) return;

    notes = notes.filter((item) => item.id !== id);
    saveNotes();
    renderNotes();
  }

  // Eventos
  btnNewNote.addEventListener('click', openNewModal);

  noteModalEl.addEventListener('shown.bs.modal', () => {
    noteTitleInput.focus();
  });

  noteForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const title = noteTitleInput.value.trim();
    const date = noteDateInput.value;
    const content = noteContentInput.value.trim();

    if (!title || !date || !content) {
      noteForm.reportValidity();
      return;
    }

    const existingId = noteIdInput.value;
    const now = Date.now();

    if (existingId) {
      notes = notes.map((note) =>
        note.id === existingId
          ? { ...note, title, date, content, updatedAt: now }
          : note
      );
    } else {
      const newNote = {
        id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
        title,
        date,
        content,
        updatedAt: now
      };
      notes.push(newNote);
    }

    saveNotes();
    renderNotes();
    noteModal.hide();
  });

  notesList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const { action, id } = button.dataset;
    if (action === 'edit') {
      openEditModal(id);
    } else if (action === 'delete') {
      deleteNote(id);
    }
  });

  searchInput.addEventListener('input', renderNotes);

  // Renderização inicial (vazio se não houver nada no LocalStorage)
  renderNotes();
})();
