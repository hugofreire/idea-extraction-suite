import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface Book {
  id: string;
  title: string;
  author: string;
  problemCount: number;
  evaluatedCount: number;
  pendingCount: number;
  totalCost?: number;
}

function BookCard({ book, onViewDetails }: { book: Book; onViewDetails: (bookId: string) => void }) {
  const completionPercentage = book.problemCount > 0 
    ? Math.round((book.evaluatedCount / book.problemCount) * 100)
    : 0;
  
  return (
    <div 
      className="card" 
      style={{ cursor: 'pointer', padding: '24px' }}
      onClick={() => onViewDetails(book.id)}
    >
      <div>
        <h3 style={{ color: '#202124', marginBottom: '8px' }}>
          📖 {book.title}
        </h3>
        <p className="text-secondary" style={{ marginBottom: '16px' }}>
          by {book.author}
        </p>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4" style={{ fontSize: '14px', color: '#5f6368' }}>
            <span>📊 {book.problemCount} problem{book.problemCount !== 1 ? 's' : ''}</span>
            <span style={{ color: '#34a853' }}>✅ {book.evaluatedCount} evaluated</span>
            <span style={{ color: '#fbbc04' }}>⏳ {book.pendingCount} pending</span>
            {book.totalCost && (
              <span style={{ color: '#ea4335' }}>💰 ${book.totalCost.toFixed(4)}</span>
            )}
          </div>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <div className="flex justify-between items-center" style={{ marginBottom: '4px' }}>
            <span style={{ fontSize: '12px', color: '#5f6368' }}>Evaluation Progress</span>
            <span style={{ fontSize: '12px', color: '#5f6368' }}>{completionPercentage}%</span>
          </div>
          <div style={{ 
            width: '100%', 
            backgroundColor: '#f1f3f4', 
            borderRadius: '4px', 
            height: '8px',
            overflow: 'hidden'
          }}>
            <div 
              style={{ 
                backgroundColor: '#1a73e8', 
                height: '8px', 
                borderRadius: '4px',
                width: `${completionPercentage}%`,
                transition: 'width 0.3s'
              }}
            />
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <button 
            className="btn-secondary"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(book.id);
            }}
          >
            View Details →
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SimpleBookList() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadBooks();
  }, []);

  const handleViewDetails = (bookId: string) => {
    navigate(`/books/${bookId}`);
  };

  const loadBooks = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/books');
      
      if (!response.ok) {
        throw new Error('Failed to fetch books');
      }
      
      const data = await response.json();
      
      if (data.success) {
        setBooks(data.books);
      } else {
        throw new Error(data.message || 'Failed to load books');
      }
    } catch (err) {
      console.error('Failed to load books:', err);
      setError(err instanceof Error ? err.message : 'Failed to load books');
    } finally {
      setLoading(false);
    }
  };

  if (error) {
    return (
      <div className="container">
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>⚠️</div>
          <h2>Failed to Load Books</h2>
          <p className="text-secondary mb-6">{error}</p>
          <button className="btn-primary" onClick={loadBooks}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card text-center py-12">
          <div className="spinner" style={{ width: '2rem', height: '2rem', margin: '0 auto 16px' }} />
          <p className="text-secondary">Loading books...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Header */}
      <div className="mb-6">
        <h1>📚 Business Ideas from Books</h1>
        <p className="text-secondary">
          Explore business problems extracted from book transcriptions and their market trend evaluations
        </p>
      </div>

      {/* Stats */}
      {books.length > 0 && (
        <div className="card mb-6" style={{ padding: '24px' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4" style={{ fontSize: '14px' }}>
              <div>
                <strong>{books.length}</strong>
                <span className="text-secondary" style={{ marginLeft: '4px' }}>books</span>
              </div>
              <div className="text-secondary">•</div>
              <div>
                <strong>{books.reduce((sum, book) => sum + book.problemCount, 0)}</strong>
                <span className="text-secondary" style={{ marginLeft: '4px' }}>total problems</span>
              </div>
              <div style={{ color: '#34a853' }}>
                <strong>{books.reduce((sum, book) => sum + book.evaluatedCount, 0)}</strong>
                <span style={{ marginLeft: '4px' }}>evaluated</span>
              </div>
              {books.some(book => book.totalCost) && (
                <>
                  <div className="text-secondary">•</div>
                  <div style={{ color: '#ea4335' }}>
                    <strong>${books.reduce((sum, book) => sum + (book.totalCost || 0), 0).toFixed(6)}</strong>
                    <span style={{ marginLeft: '4px' }}>total cost</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Books Grid */}
      {books.length > 0 ? (
        <div className="grid grid-cols-3">
          {books.map((book) => (
            <BookCard key={book.id} book={book} onViewDetails={handleViewDetails} />
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>📚</div>
          <h2>No books available</h2>
          <p className="text-secondary">
            There are no books in the dataset yet.
          </p>
        </div>
      )}
    </div>
  );
}