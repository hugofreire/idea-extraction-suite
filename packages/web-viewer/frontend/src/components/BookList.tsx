import { useState, useEffect, useMemo } from 'react';
import type { BookSummary, LoadingState } from '../types';
import { getBooks, getBookCompletionPercentage, debounce } from '../utils/api';

interface BookCardProps {
  book: BookSummary;
  onViewDetails: (bookId: string) => void;
}

function BookCard({ book, onViewDetails }: BookCardProps) {
  const completionPercentage = getBookCompletionPercentage(book);
  
  return (
    <div className="card" onClick={() => onViewDetails(book.id)} style={{ cursor: 'pointer', padding: '24px' }}>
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

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isLoading: boolean;
}

function SearchBar({ searchQuery, onSearchChange, isLoading }: SearchBarProps) {
  const [localQuery, setLocalQuery] = useState(searchQuery);

  const debouncedSearch = useMemo(
    () => debounce((query: string) => onSearchChange(query), 300),
    [onSearchChange]
  );

  useEffect(() => {
    debouncedSearch(localQuery);
  }, [localQuery, debouncedSearch]);

  return (
    <div className="mb-6" style={{ position: 'relative' }}>
      <div style={{ position: 'relative' }}>
        <input
          type="text"
          placeholder="Search books by title, author, or problem description..."
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          className="input"
          style={{ paddingLeft: '40px' }}
        />
        <div style={{
          position: 'absolute',
          left: '12px',
          top: '50%',
          transform: 'translateY(-50%)',
          color: '#5f6368'
        }}>
          {isLoading ? (
            <div className="spinner" />
          ) : (
            <span>🔍</span>
          )}
        </div>
        {localQuery && (
          <button
            onClick={() => {
              setLocalQuery('');
              onSearchChange('');
            }}
            style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#5f6368',
              fontSize: '18px'
            }}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

interface StatsBarProps {
  books: BookSummary[];
  searchQuery: string;
}

function StatsBar({ books, searchQuery }: StatsBarProps) {
  const totalProblems = books.reduce((sum, book) => sum + book.problemCount, 0);
  const totalEvaluated = books.reduce((sum, book) => sum + book.evaluatedCount, 0);
  const totalPending = books.reduce((sum, book) => sum + book.pendingCount, 0);
  
  const successRate = totalProblems > 0 
    ? ((totalEvaluated / totalProblems) * 100).toFixed(1)
    : '0.0';

  return (
    <div className="card mb-6" style={{ padding: '24px' }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4" style={{ fontSize: '14px' }}>
          <div>
            <strong>{books.length}</strong>
            <span className="text-secondary" style={{ marginLeft: '4px' }}>
              book{books.length !== 1 ? 's' : ''}{searchQuery ? ' found' : ''}
            </span>
          </div>
          <div className="text-secondary">•</div>
          <div>
            <strong>{totalProblems}</strong>
            <span className="text-secondary" style={{ marginLeft: '4px' }}>total problems</span>
          </div>
          <div style={{ color: '#34a853' }}>
            <strong>{totalEvaluated}</strong>
            <span style={{ marginLeft: '4px' }}>evaluated</span>
          </div>
          <div style={{ color: '#fbbc04' }}>
            <strong>{totalPending}</strong>
            <span style={{ marginLeft: '4px' }}>pending</span>
          </div>
        </div>
        <div style={{ fontSize: '14px', color: '#5f6368' }}>
          <strong>{successRate}%</strong> success rate
        </div>
      </div>
    </div>
  );
}

interface BookListProps {
  onBookSelect?: (bookId: string) => void;
}

export default function BookList({ onBookSelect }: BookListProps) {
  const [books, setBooks] = useState<BookSummary[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<BookSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState<LoadingState>({
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    loadBooks();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredBooks(books);
    } else {
      handleSearch(searchQuery);
    }
  }, [searchQuery, books]);

  const loadBooks = async () => {
    try {
      setLoading({ isLoading: true, error: null });
      const booksData = await getBooks();
      setBooks(booksData);
      setFilteredBooks(booksData);
    } catch (error) {
      console.error('Failed to load books:', error);
      setLoading({ 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'Failed to load books' 
      });
    } finally {
      setLoading(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleSearch = async (query: string) => {
    if (query.trim() === '') {
      setFilteredBooks(books);
      return;
    }

    try {
      setLoading({ isLoading: true, error: null });
      
      const searchResults = await getBooks(query);
      setFilteredBooks(searchResults);
      
    } catch (error) {
      console.error('Search failed:', error);
      const localResults = books.filter(book => 
        book.title.toLowerCase().includes(query.toLowerCase()) ||
        book.author.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredBooks(localResults);
    } finally {
      setLoading(prev => ({ ...prev, isLoading: false }));
    }
  };

  const handleBookSelect = (bookId: string) => {
    if (onBookSelect) {
      onBookSelect(bookId);
    } else {
      console.log('Selected book:', bookId);
      alert(`Navigate to book details: ${bookId}`);
    }
  };

  if (loading.error) {
    return (
      <div className="container">
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>⚠️</div>
          <h2>Failed to Load Books</h2>
          <p className="text-secondary mb-6">{loading.error}</p>
          <button 
            className="btn-primary"
            onClick={loadBooks}
          >
            Try Again
          </button>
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

      {/* Search Bar */}
      <SearchBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isLoading={loading.isLoading}
      />

      {/* Stats Bar */}
      {filteredBooks.length > 0 && (
        <StatsBar books={filteredBooks} searchQuery={searchQuery} />
      )}

      {/* Loading State */}
      {loading.isLoading && (
        <div className="card text-center py-12">
          <div className="spinner" style={{ width: '2rem', height: '2rem', margin: '0 auto 16px' }} />
          <p className="text-secondary">Loading books...</p>
        </div>
      )}

      {/* Empty State */}
      {!loading.isLoading && filteredBooks.length === 0 && (
        <div className="card text-center py-12">
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>📚</div>
          <h2>
            {searchQuery ? 'No books found' : 'No books available'}
          </h2>
          <p className="text-secondary">
            {searchQuery 
              ? `No books match your search for "${searchQuery}"`
              : 'There are no books in the dataset yet.'
            }
          </p>
          {searchQuery && (
            <button 
              className="btn-secondary"
              style={{ marginTop: '16px' }}
              onClick={() => setSearchQuery('')}
            >
              Clear Search
            </button>
          )}
        </div>
      )}

      {/* Books Grid */}
      {!loading.isLoading && filteredBooks.length > 0 && (
        <div className="grid grid-cols-3">
          {filteredBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onViewDetails={handleBookSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}