# Todo Frontend

A simple vanilla JavaScript frontend for the Todo API.

## Features

- ✅ Add new todos
- ✅ Mark todos as complete/incomplete
- ✅ Edit existing todos
- ✅ Delete todos
- ✅ Filter todos (All, Pending, Completed)
- ✅ Search todos
- ✅ Responsive design

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Make sure your Todo API is running on `http://localhost:8080`

## Build for Production

```bash
npm run build
```

## Docker

```bash
# Build Docker image
docker build -t todo-frontend .

# Run container
docker run -p 3000:80 todo-frontend
```

## API Connection

The frontend connects to the Todo API at `http://localhost:8080/api/v1/todos`.

Make sure your Spring Boot Todo API is running before starting the frontend.
