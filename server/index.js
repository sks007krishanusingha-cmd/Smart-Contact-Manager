import express from 'express'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const currentFolder = dirname(fileURLToPath(import.meta.url))
const dataFolder = join(currentFolder, '../data')
const dataFile = join(dataFolder, 'contacts.json')

const sampleContacts = [
  { id: 1, name: 'Dr. Ananya Sen', phone: '9876543210', category: 'Doctors', notes: 'Family doctor', favorite: true, photo: '', reminderAt: '', reminderText: '', interactions: [] },
  { id: 2, name: 'Riya Sharma', phone: '9876501234', category: 'Friends', notes: 'College friend', favorite: false, photo: '', reminderAt: '', reminderText: '', interactions: [] },
  { id: 3, name: 'Home Help Service', phone: '9123456780', category: 'Household Workers', notes: 'Morning visit', favorite: false, photo: '', reminderAt: '', reminderText: '', interactions: [] },
]

app.use(express.json())

function readContacts() {
  if (!existsSync(dataFile)) {
    mkdirSync(dataFolder, { recursive: true })
    writeFileSync(dataFile, JSON.stringify(sampleContacts, null, 2))
  }
  return JSON.parse(readFileSync(dataFile, 'utf8'))
}

function saveContacts(contacts) {
  writeFileSync(dataFile, JSON.stringify(contacts, null, 2))
}

app.get('/api/contacts', (request, response) => {
  response.json(readContacts())
})

app.post('/api/contacts', (request, response) => {
  const { name, phone, category, notes = '', photo = '', reminderAt = '', reminderText = '' } = request.body
  if (!name?.trim() || !phone?.trim() || !category?.trim()) {
    return response.status(400).json({ message: 'Name, phone, and category are required.' })
  }

  const contacts = readContacts()
  const contact = { id: Date.now(), name: name.trim(), phone: phone.trim(), category, notes: notes.trim(), photo, reminderAt, reminderText: reminderText.trim(), favorite: false, interactions: [] }
  contacts.unshift(contact)
  saveContacts(contacts)
  response.status(201).json(contact)
})

app.patch('/api/contacts/:id', (request, response) => {
  const contacts = readContacts()
  const contact = contacts.find((item) => item.id === Number(request.params.id))
  if (!contact) return response.status(404).json({ message: 'Contact not found.' })

  const { name, phone, category, notes, favorite, photo, reminderAt, reminderText } = request.body
  if (name !== undefined) contact.name = name.trim()
  if (phone !== undefined) contact.phone = phone.trim()
  if (category !== undefined) contact.category = category
  if (notes !== undefined) contact.notes = notes.trim()
  if (favorite !== undefined) contact.favorite = favorite
  if (photo !== undefined) contact.photo = photo
  if (reminderAt !== undefined) contact.reminderAt = reminderAt
  if (reminderText !== undefined) contact.reminderText = reminderText.trim()
  if (!contact.interactions) contact.interactions = []
  saveContacts(contacts)
  response.json(contact)
})

app.post('/api/contacts/:id/interactions', (request, response) => {
  const contacts = readContacts()
  const contact = contacts.find((item) => item.id === Number(request.params.id))
  const note = request.body.note?.trim()
  if (!contact) return response.status(404).json({ message: 'Contact not found.' })
  if (!note) return response.status(400).json({ message: 'Interaction note is required.' })

  if (!contact.interactions) contact.interactions = []
  const interaction = { id: Date.now(), note, createdAt: new Date().toISOString() }
  contact.interactions.unshift(interaction)
  saveContacts(contacts)
  response.status(201).json(interaction)
})

app.delete('/api/contacts/:id', (request, response) => {
  const contacts = readContacts()
  const remainingContacts = contacts.filter((item) => item.id !== Number(request.params.id))
  if (remainingContacts.length === contacts.length) return response.status(404).json({ message: 'Contact not found.' })
  saveContacts(remainingContacts)
  response.status(204).end()
})

app.listen(5000, () => {
  console.log('Smart Contact Manager server running on http://localhost:5000')
})
