import { useEffect, useMemo, useState } from 'react'
import './App.css'

const categories = ['Family', 'Friends', 'Doctors', 'Household Workers', 'Emergency', 'Other']
const icons = { Family: '👨‍👩‍👧', Friends: '👥', Doctors: '🩺', 'Household Workers': '🏠', Emergency: '🚨', Other: '➕' }
const emptyContact = { name: '', phone: '', category: 'Family', notes: '', photo: '', reminderAt: '', reminderText: '' }

function App() {
  const [contacts, setContacts] = useState([])
  const [query, setQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [form, setForm] = useState(emptyContact)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [historyContact, setHistoryContact] = useState(null)
  const [interactionText, setInteractionText] = useState('')
  const [message, setMessage] = useState('')
  const [voiceStatus, setVoiceStatus] = useState('')

  async function loadContacts() {
    try {
      const response = await fetch('/api/contacts')
      setContacts(await response.json())
    } catch { setMessage('Backend is not running. Use npm run server in another terminal.') }
  }

  useEffect(() => { loadContacts() }, [])

  const filteredContacts = useMemo(() => contacts.filter((contact) => {
    const text = `${contact.name} ${contact.phone} ${contact.category}`.toLowerCase()
    return (selectedCategory === 'All' || contact.category === selectedCategory) && text.includes(query.toLowerCase())
  }), [contacts, query, selectedCategory])

  const reminders = useMemo(() => contacts.filter((contact) => contact.reminderAt).sort((a, b) => new Date(a.reminderAt) - new Date(b.reminderAt)), [contacts])

  function openAddForm() { setEditingId(null); setForm(emptyContact); setShowForm(true) }
  function openEditForm(contact) { setEditingId(contact.id); setForm({ name: contact.name, phone: contact.phone, category: contact.category, notes: contact.notes || '', photo: contact.photo || '', reminderAt: contact.reminderAt || '', reminderText: contact.reminderText || '' }); setShowForm(true) }

  async function saveContact(event) {
    event.preventDefault()
    const response = await fetch(editingId ? `/api/contacts/${editingId}` : '/api/contacts', { method: editingId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    if (!response.ok) return setMessage('Please enter name, phone number, and category.')
    setShowForm(false); setMessage(editingId ? 'Contact updated.' : 'Contact added.'); loadContacts()
  }

  function handlePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return setMessage('Please choose an image file only.')
    if (file.size > 2 * 1024 * 1024) return setMessage('Please choose an image below 2 MB.')
    const reader = new FileReader()
    reader.onload = () => setForm({ ...form, photo: reader.result })
    reader.readAsDataURL(file)
  }

  async function toggleFavorite(contact) { await fetch(`/api/contacts/${contact.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ favorite: !contact.favorite }) }); loadContacts() }
  async function deleteContact(id) { if (!window.confirm('Delete this contact?')) return; await fetch(`/api/contacts/${id}`, { method: 'DELETE' }); setMessage('Contact deleted.'); loadContacts() }

  async function addInteraction(event) {
    event.preventDefault()
    const response = await fetch(`/api/contacts/${historyContact.id}/interactions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: interactionText }) })
    if (!response.ok) return
    const interaction = await response.json()
    setHistoryContact({ ...historyContact, interactions: [interaction, ...(historyContact.interactions || [])] })
    setInteractionText('')
    loadContacts()
  }

  function startVoiceCommand() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) return setVoiceStatus('Voice command works in Chrome or Edge browser.')
    const recognition = new Recognition()
    recognition.lang = 'en-US'
    recognition.onstart = () => setVoiceStatus('Listening... say “show doctors” or “add contact”.')
    recognition.onresult = (event) => {
      const command = event.results[0][0].transcript.toLowerCase()
      setVoiceStatus(`Heard: “${command}”`)
      if (command.includes('add contact')) return openAddForm()
      if (command.includes('show all')) return setSelectedCategory('All')
      const category = categories.find((item) => command.includes(item.toLowerCase()) || (item === 'Doctors' && command.includes('doctor')) || (item === 'Friends' && command.includes('friend')))
      if (category) return setSelectedCategory(category)
      const searchWords = command.replace(/search|find|contact/g, '').trim()
      if (searchWords) setQuery(searchWords)
    }
    recognition.onerror = () => setVoiceStatus('Microphone access was not available.')
    recognition.start()
  }

  function formatDate(value) { return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) }

  return (
    <main className="app-shell">
      <div className="app-container">
        <header className="header"><div><p className="eyebrow">YOUR PERSONAL CONTACT BOOK</p><h1>Smart Contact Manager</h1><p>Keep important people one click away.</p></div><div className="header-actions"><button className="voice-button" onClick={startVoiceCommand}>🎙 Voice Command</button><button className="primary" onClick={openAddForm}>+ Add Contact</button></div></header>
        {voiceStatus && <p className="voice-status">{voiceStatus}</p>}
        <div className="search-bar"><span>🔎</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, phone, or category..." /><b>{contacts.length} saved</b></div>

        <section className="reminder-section"><div className="title-row"><div><p className="eyebrow">REMINDERS</p><h2>Upcoming Calls & Follow-ups</h2></div><span>{reminders.length} active</span></div>{reminders.length === 0 ? <p className="no-reminders">Add a reminder while creating or editing a contact.</p> : <div className="reminder-list">{reminders.map((contact) => <article className="reminder-card" key={contact.id}><span>⏰</span><div><strong>{contact.reminderText || `Call ${contact.name}`}</strong><p>{contact.name} · {formatDate(contact.reminderAt)}</p></div><a href={`tel:${contact.phone}`}>Call now</a></article>)}</div>}</section>

        <section><div className="title-row"><div><p className="eyebrow">STEP 2</p><h2>Contact Categories</h2></div><button className="small-button" onClick={() => setSelectedCategory('All')}>Show All</button></div><div className="category-grid">{categories.map((category) => <button key={category} className={selectedCategory === category ? 'active category' : 'category'} onClick={() => setSelectedCategory(category)}><span>{icons[category]}</span>{category}</button>)}</div></section>
        <section className="contacts"><div className="title-row"><div><p className="eyebrow">CONTACTS</p><h2>{selectedCategory === 'All' ? 'All Contacts' : selectedCategory}</h2></div><span>{filteredContacts.length} contact(s)</span></div>{message && <p className="message">{message}</p>}
          {filteredContacts.length === 0 ? <div className="empty"><p>No contacts found.</p><button className="primary" onClick={openAddForm}>Add Contact</button></div> : <div className="contact-grid">{filteredContacts.map((contact) => <article className="card" key={contact.id}><div className="card-head">{contact.photo ? <img className="avatar photo" src={contact.photo} alt={`${contact.name}'s profile`} /> : <div className="avatar">{contact.name[0].toUpperCase()}</div>}<button className="star" onClick={() => toggleFavorite(contact)}>{contact.favorite ? '★' : '☆'}</button></div><span className="badge">{contact.category}</span><h3>{contact.name}</h3><a href={`tel:${contact.phone}`}>☎ {contact.phone}</a><p className="notes">{contact.notes || 'No notes added.'}</p><div className="actions"><a className="call" href={`tel:${contact.phone}`}>Call</a><button onClick={() => setHistoryContact(contact)}>History</button><button onClick={() => openEditForm(contact)}>Edit</button><button className="delete" onClick={() => deleteContact(contact.id)}>Delete</button></div></article>)}</div>}
        </section>
      </div>

      {showForm && <div className="modal"><form onSubmit={saveContact}><div className="form-top"><div><p className="eyebrow">CONTACT DETAILS</p><h2>{editingId ? 'Edit Contact' : 'Add Contact'}</h2></div><button type="button" className="close" onClick={() => setShowForm(false)}>×</button></div><label>Name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Phone Number<input required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Photo (optional)<input type="file" accept="image/*" onChange={handlePhoto} /></label>{form.photo && <img className="preview-photo" src={form.photo} alt="Selected contact" />}<label>General Notes<textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label><div className="reminder-form"><p className="eyebrow">CALL REMINDER</p><label>Reminder Date & Time<input type="datetime-local" value={form.reminderAt} onChange={(event) => setForm({ ...form, reminderAt: event.target.value })} /></label><label>Reminder Message<input value={form.reminderText} onChange={(event) => setForm({ ...form, reminderText: event.target.value })} placeholder="Example: Call doctor for appointment" /></label></div><div className="form-actions"><button type="button" className="small-button" onClick={() => setShowForm(false)}>Cancel</button><button className="primary">Save Contact</button></div></form></div>}

      {historyContact && <div className="modal"><section className="history-modal"><div className="form-top"><div><p className="eyebrow">INTERACTION HISTORY</p><h2>{historyContact.name}</h2></div><button className="close" onClick={() => setHistoryContact(null)}>×</button></div><form onSubmit={addInteraction} className="interaction-form"><label>Add an interaction note<textarea required value={interactionText} onChange={(event) => setInteractionText(event.target.value)} placeholder="Example: Called about appointment. They will confirm tomorrow." /></label><button className="primary">Save History Note</button></form><div className="history-list">{(historyContact.interactions || []).length === 0 ? <p>No interaction notes yet.</p> : historyContact.interactions.map((item) => <article key={item.id}><strong>{item.note}</strong><span>{formatDate(item.createdAt)}</span></article>)}</div></section></div>}
    </main>
  )
}

export default App
