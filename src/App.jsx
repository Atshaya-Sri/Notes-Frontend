// src/App.jsx

import { useState, useEffect } from 'react';
import './App.css';

// --- Icons (simple placeholders) ---
const SunIcon = () => '☀️';
const MoonIcon = () => '🌙';
const NotesIcon = () => '📄';
const ArchiveIcon = () => '📦';
const BinIcon = () => '🗑️';

function App() {
  const [summary, setSummary] = useState(""); // Holds the summary text
  const [isSummarizing, setIsSummarizing] = useState(false); // Shows a loading spinner/text
  const [notes, setNotes] = useState([]);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteContent, setNewNoteContent] = useState("");
  const [theme, setTheme] = useState('dark');
  const [searchTerm, setSearchTerm] = useState("");
  const [editingNote, setEditingNote] = useState(null);
  const [currentEditTitle, setCurrentEditTitle] = useState("");
  const [currentEditContent, setCurrentEditContent] = useState("");
  const [view, setView] = useState('notes'); // 'notes', 'archive', or 'bin'
  
  // --- IMPORTANT ---
  const API_BASE_URL = "https://notes-app-final-is02.onrender.com/api/notes";
  // ---------------

  const fetchNotes = () => {
    fetch(API_BASE_URL)
      .then(response => response.json())
      .then(data => setNotes(data.reverse()))
      .catch(error => console.error("Error fetching notes:", error));
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!newNoteTitle && !newNoteContent) return; // Don't save empty notes
    const newNote = { title: newNoteTitle, content: newNoteContent };

    fetch(API_BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newNote),
    })
    .then(response => response.json())
    .then(savedNote => {
      setNotes(currentNotes => [savedNote, ...currentNotes]);
      setNewNoteTitle("");
      setNewNoteContent("");
    })
    .catch(error => console.error("Error saving note:", error));
  };

  const handleDelete = (id) => {
    if (!window.confirm("Are you sure you want to delete this note?")) return;

    fetch(`${API_BASE_URL}/${id}`, { method: 'DELETE' })
    .then(response => {
      if (response.ok) {
        setNotes(currentNotes => currentNotes.filter(note => note.id !== id));
      } else { throw new Error('Failed to delete'); }
    })
    .catch(error => console.error("Error deleting note:", error));
  };

  const handleEditClick = (note) => {
    setEditingNote(note); // Set the note to be edited
    setCurrentEditTitle(note.title); // Pre-fill modal form
    setCurrentEditContent(note.content); // Pre-fill modal form
  };

  const handleEditCancel = () => {
    setEditingNote(null); // Close the modal
  };

  const handleEditUpdate = (event) => {
    event.preventDefault();

    // The note ID we are updating
    const noteId = editingNote.id;
    
    // The updated data
    const updatedNote = {
      title: currentEditTitle,
      content: currentEditContent
    };

    // Make the PUT request
    fetch(`${API_BASE_URL}/${noteId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedNote)
    })
    .then(response => {
      if (!response.ok) { throw new Error('Failed to update note'); }
      return response.json();
    })
    .then(savedNote => {
      // Update the note in the main 'notes' list
      setNotes(currentNotes => 
        currentNotes.map(note => 
          note.id === noteId ? savedNote : note 
        )
      );
      // Close the modal
      setEditingNote(null);
    })
    .catch(error => {
      console.error("Error updating note:", error);
      alert("Failed to update note. Check console for details.");
    });
  };
  // --- New Summarize Function ---
  const handleSummarize = (note) => {
    setIsSummarizing(true); // Show loading
    setSummary(""); // Clear old summary

    fetch(`${API_BASE_URL}/${note.id}/summarize`, {
      method: 'POST'
    })
    .then(res => res.text()) // The API returns plain text, not JSON
    .then(summaryText => {
      setSummary(summaryText); // Show the summary modal
    })
    .catch(err => {
      console.error("Error summarizing:", err);
      setSummary("Failed to get summary.");
    })
    .finally(() => {
      setIsSummarizing(false); // Hide loading
    });
  };

  // --- New function to close the modal ---
  const closeSummaryModal = () => {
    setSummary("");
  };

// --- New Status Update Functions ---

// This is a generic function to call our new status endpoints
const updateNoteStatus = (noteId, status) => {
  // 'status' will be 'archive', 'bin', or 'restore'
  fetch(`${API_BASE_URL}/${noteId}/${status}`, {
    method: 'PUT',
  })
  .then(res => res.json())
  .then(updatedNote => {
    // Update the note in our main 'notes' list
    setNotes(currentNotes => 
      currentNotes.map(n => n.id === noteId ? updatedNote : n)
    );
  })
  .catch(err => console.error(`Error: ${err}`));
};

// --- Permanently Delete (for the Bin) ---
const handleDeletePermanent = (id) => {
  if (!window.confirm("This will delete the note forever. Are you sure?")) return;

  fetch(`${API_BASE_URL}/${id}`, { method: 'DELETE' })
    .then(res => {
      if (res.ok) {
        setNotes(currentNotes => currentNotes.filter(n => n.id !== id));
      } else { throw new Error("Failed to delete"); }
    })
    .catch(err => console.error("Error deleting note:", err));
};
  const toggleTheme = () => {
    setTheme(currentTheme => (currentTheme === 'light' ? 'dark' : 'light'));
  };

  // --- THE DUPLICATE BLOCK WAS REMOVED FROM HERE ---

  const filteredNotes = notes
    // First, filter by the search term (now safe from null errors)
    .filter(note => {
      // Make sure search term, title, and content exist before searching
      const safeSearchTerm = searchTerm.toLowerCase();
      const safeTitle = note.title ? note.title.toLowerCase() : "";
      const safeContent = note.content ? note.content.toLowerCase() : "";

      return safeTitle.includes(safeSearchTerm) || safeContent.includes(safeSearchTerm);
    })
    // THEN, filter by the current view
    .filter(note => {
      if (view === 'notes') return note.status === 'active' || !note.status;
      if (view === 'archive') return note.status === 'archived';
      if (view === 'bin') return note.status === 'binned';
      
      // This was the other bug. It should be false!
      return false; 
    });
  
  // --- This is the new Google Keep Layout ---
  return (
    <div className="app-container" data-theme={theme}>
      
      {/* --- 1. HEADER --- */}
      <header className="app-header">
        <div className="header-left">
          <button className="menu-button">☰</button>
          <span>Shaywrites</span>
        </div>
        <div className="header-center">
          <input 
            type="search"
            className="search-bar"
            placeholder="Search"
            value={searchTerm}
            onChange={e => setSearchTerm(e.g.target.value)}
          />
        </div>
        <div className="header-right">
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
          </button>
          {/* Add other icons here (list/grid, settings) */}
        </div>
      </header>
      
      {/* --- 2. APP BODY (Sidebar + Content) --- */}
      <div className="app-body-container">
        
        {/* --- 2a. SIDEBAR --- */}
        <nav className="app-sidebar">
          <ul>
          <li 
            className={view === 'notes' ? 'active' : ''}
            onClick={() => setView('notes')}
          >
            <NotesIcon /> <span>Notes</span>
          </li>
          <li 
            className={view === 'archive' ? 'active' : ''}
            onClick={() => setView('archive')}
          >
            <ArchiveIcon /> <span>Archive</span>
          </li>
          <li 
            className={view === 'bin' ? 'active' : ''}
            onClick={() => setView('bin')}
          >
            <BinIcon /> <span>Bin</span>
          </li>
          </ul>
        </nav>
        
        {/* --- 2b. MAIN CONTENT AREA --- */}
        <main className="app-main-content">
          
          {/* --- CREATE NOTE FORM (styled like Google Keep) --- */}
          <div className="note-form-container">
            <form className="note-form" onSubmit={handleSubmit}>
              <input 
                type="text" 
                className="note-form-title"
                placeholder="Title"
                value={newNoteTitle}
                onChange={e => setNewNoteTitle(e.target.value)}
              />
              <textarea
                placeholder="Take a note..."
                value={newNoteContent}
                onChange={e => setNewNoteContent(e.target.value)}
                rows="3"
                required
              />
              <button type="submit" className="note-form-submit">Add</button>
            </form>
          </div>
          
          {/* --- NOTES GRID (Masonry Layout) --- */}
          <div className="notes-grid-container">
            <div className="notes-grid">
              {filteredNotes.map(note => (
                <div key={note.id} className="note-card">
                  <div className="note-card-content">
                    <h2>{note.title}</h2>
                    <p>{note.content}</p>
                  </div>
                  <div className="note-card-actions">

  {/* --- Buttons for NOTES view --- */}
  {view === 'notes' && (
    <>
      <button className="icon-button" onClick={() => handleEditClick(note)}>
        Edit
      </button>
      <button className="icon-button" onClick={() => updateNoteStatus(note.id, 'archive')}>
        Archive
      </button>
      <button className="icon-button delete-button" onClick={() => updateNoteStatus(note.id, 'bin')}>
        Bin
      </button>
      <button 
        onClick={() => handleSummarize(note)}
        disabled={isSummarizing} // Disable button while loading
      >
        {isSummarizing ? "..." : "Summarize"}
      </button>
    </>
  )}

  {/* --- Buttons for ARCHIVE view --- */}
  {view === 'archive' && (
    <>
      <button className="icon-button" onClick={() => updateNoteStatus(note.id, 'restore')}>
        Unarchive
      </button>
      <button className="icon-button delete-button" onClick={() => updateNoteStatus(note.id, 'bin')}>
        Move to Bin
      </button>
    </>
  )}

  {/* --- Buttons for BIN view --- */}
  {view === 'bin' && (
    <>
      <button className="icon-button" onClick={() => updateNoteStatus(note.id, 'restore')}>
        Restore
      </button>
      <button className="icon-button delete-button" onClick={() => handleDeletePermanent(note.id)}>
        Delete Forever
      </button>
    </>
  )}

</div>
                </div>
              ))}
            </div>
            {filteredNotes.length === 0 && (
              <p className="empty-notes-message">
                {notes.length > 0 ? "No notes match search." : "Notes you add will appear here."}
              </p>
            )}
          </div>
        </main>
      </div>

      {/* --- EDIT MODAL (No layout change needed) --- */}
      {editingNote && (
        <div className="modal-overlay" onClick={handleEditCancel}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <form className="edit-form" onSubmit={handleEditUpdate}>
              <h2>Edit Note</h2>
              <input 
                type="text" 
                value={currentEditTitle}
                onChange={e => setCurrentEditTitle(e.target.value)}
                required 
              />
              <textarea
                rows="10"
                value={currentEditContent}
                onChange={e => setCurrentEditContent(e.target.value)}
                required
              />
              <div className="edit-form-actions">
                <button type="submit" className="button-primary">Save Changes</button>
                <button type="button" className="button-secondary" onClick={handleEditCancel}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
      

      {/* --- NEW SUMMARY MODAL --- */}
      {summary && (
        <div className="modal-overlay" onClick={closeSummaryModal}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="summary-modal">
              <h2>AI Summary</h2>
              <p className="summary-text">{summary}</p>
              <div className="edit-form-actions">
                <button 
                  type="button" 
                  className="button-primary" 
                  onClick={closeSummaryModal}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    
    </div>
  );
}

export default App;