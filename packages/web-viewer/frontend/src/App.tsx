import { Routes, Route } from 'react-router-dom'
import SimpleBookList from './components/SimpleBookList'
import BookDetail from './components/BookDetail'
import ProblemDetail from './components/ProblemDetail'

function App() {
  return (
    <Routes>
      <Route path="/" element={<SimpleBookList />} />
      <Route path="/books/:bookId" element={<BookDetail />} />
      <Route path="/problems/:problemId" element={<ProblemDetail />} />
    </Routes>
  );
}

export default App