# Smart Contact Manager

A simple full-stack React project for managing important contacts. It is designed with large buttons, simple navigation, and clear categories so that it is easy for every user, including elderly users.

## Features

- View all saved contacts
- Search by name, phone number, or category
- Select Family, Friends, Doctors, Household Workers, Emergency, or Other
- Add a contact with name, phone number, category, and notes
- Edit or delete a contact
- Mark important contacts as favourites
- Call a contact from the Call button on a phone
- Store contacts in a local JSON data file through an Express backend

## Technology Used

- Frontend: React + Vite
- Backend: Node.js + Express
- Data storage: JSON file (`data/contacts.json`)
- Styling: CSS

## How to Run

Open two terminals in the project folder.

Terminal 1:

```bash
npm run server
```

Terminal 2:

```bash
npm run dev
```

Then open the local address shown by Vite, normally `http://localhost:5173`.

## Main Files

- `src/App.jsx` - React interface and contact actions
- `src/App.css` - interface styling
- `server/index.js` - Express API and contact data operations
- `data/contacts.json` - saved contact data, created automatically when the server first runs
