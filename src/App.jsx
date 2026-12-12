
import { useEffect, useState } from 'react'
import './App.css'

const API_KEY = import.meta.env.VITE_OMDB_API_KEY
const API_URL = 'https://www.omdbapi.com/'

function App() {
  const [search, setSearch] = useState('')
  const [movies, setMovies] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalResults, setTotalResults] = useState(0)
  const [selectedMovie, setSelectedMovie] = useState(null)
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('movieFavorites')) || {}
    } catch {
      return {}
    }
  })
  const [view, setView] = useState('search')

  // Save favorites
  useEffect(() => {
    localStorage.setItem('movieFavorites', JSON.stringify(favorites))
  }, [favorites])

  // Search movies
  const searchMovies = async (query, currentPage = 1) => {
    if (!API_KEY) {
      setError('API key not found. Please check your .env file.')
      return
    }

    if (!query.trim()) {
      setError('Please enter a movie name.')
      return
    }

    setLoading(true)
    setError('')
    setMovies([])
    setView('search')
    setSelectedMovie(null)

    try {
      const response = await fetch(
        `${API_URL}?apikey=${API_KEY}&s=${encodeURIComponent(query)}&page=${currentPage}&type=movie`
      )

      const data = await response.json()

      if (data.Response === 'True') {
        setMovies(data.Search)
        setTotalResults(Number(data.totalResults))
        setPage(currentPage)
      } else {
        setError(data.Error || 'No movies found.')
        setTotalResults(0)
      }
    } catch {
      setError('Something went wrong. Please check your internet connection.')
    } finally {
      setLoading(false)
    }
  }

  // Handle search
  const handleSearch = (e) => {
    e.preventDefault()
    searchMovies(search, 1)
  }

  // Get movie details
  const showMovieDetails = async (imdbID) => {
    if (!API_KEY) {
      setError('API key not found. Please check your .env file.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}?apikey=${API_KEY}&i=${imdbID}&plot=full`
      )

      const data = await response.json()

      if (data.Response === 'True') {
        setSelectedMovie(data)
      } else {
        setError(data.Error || 'Unable to load movie details.')
      }
    } catch {
      setError('Unable to load movie details.')
    } finally {
      setLoading(false)
    }
  }

  // Add or remove favorite
  const toggleFavorite = (movie) => {
    setFavorites((previous) => {
      const updated = { ...previous }

      if (updated[movie.imdbID]) {
        delete updated[movie.imdbID]
      } else {
        updated[movie.imdbID] = movie
      }

      return updated
    })
  }

  // Pagination
  const totalPages = Math.ceil(totalResults / 10)

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      searchMovies(search, newPage)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  // Movie card
  const MovieCard = ({ movie }) => (
    <article className="movie-card">

      <div
        className="poster-container"
        onClick={() => showMovieDetails(movie.imdbID)}
      >
        {movie.Poster && movie.Poster !== 'N/A' ? (
          <img
            src={movie.Poster}
            alt={movie.Title}
            className="movie-poster"
          />
        ) : (
          <div className="no-poster">
            No Poster Available
          </div>
        )}
      </div>

      <div className="movie-info">
        <h3>{movie.Title}</h3>
        <p>{movie.Year}</p>

        <button
          className="details-btn"
          onClick={() => showMovieDetails(movie.imdbID)}
        >
          View Details
        </button>

        <button
          className={`favorite-btn ${favorites[movie.imdbID] ? 'active' : ''}`}
          onClick={() => toggleFavorite(movie)}
        >
          {favorites[movie.imdbID]
            ? 'Remove Favorite'
            : 'Add Favorite'}
        </button>
      </div>

    </article>
  )

  const favoriteMovies = Object.values(favorites)

  return (
    <div className="app">

      <header className="header">
        <h1>Movie Explorer</h1>
        <p>Discover your favourite movies</p>
      </header>

      <nav className="navbar">
        <button
          className={view === 'search' ? 'nav-active' : ''}
          onClick={() => {
            setView('search')
            setSelectedMovie(null)
            setError('')
          }}
        >
          Search Movies
        </button>

        <button
          className={view === 'favorites' ? 'nav-active' : ''}
          onClick={() => {
            setView('favorites')
            setSelectedMovie(null)
            setError('')
          }}
        >
          Favorites ({favoriteMovies.length})
        </button>
      </nav>

      <main className="container">

        {view === 'search' && (
          <>
            <section className="search-section">
              <h2>Find Your Movie</h2>

              <form onSubmit={handleSearch}>
                <input
                  type="search"
                  placeholder="Search movies by title..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <button type="submit" disabled={loading}>
                  Search
                </button>
              </form>
            </section>

            {loading && (
              <p className="message">Loading movies...</p>
            )}

            {error && (
              <p className="error-message">{error}</p>
            )}

            {!loading && !error && movies.length === 0 && (
              <p className="message">
                Search for a movie to explore!
              </p>
            )}

            {!loading && movies.length > 0 && (
              <>
                <h2 className="section-title">
                  Search Results
                </h2>

                <div className="movie-grid">
                  {movies.map((movie) => (
                    <MovieCard
                      key={movie.imdbID}
                      movie={movie}
                    />
                  ))}
                </div>

                <div className="pagination">
                  <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1 || loading}
                  >
                    Previous
                  </button>

                  <span>
                    Page {page} of {totalPages}
                  </span>

                  <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page >= totalPages || loading}
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {view === 'favorites' && (
          <section>
            <h2 className="section-title">
              My Favorite Movies
            </h2>

            {favoriteMovies.length === 0 ? (
              <p className="message">
                You haven't added any favorite movies yet.
              </p>
            ) : (
              <div className="movie-grid">
                {favoriteMovies.map((movie) => (
                  <MovieCard
                    key={movie.imdbID}
                    movie={movie}
                  />
                ))}
              </div>
            )}
          </section>
        )}

      </main>

      {selectedMovie && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedMovie(null)}
        >
          <div
            className="movie-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-btn"
              onClick={() => setSelectedMovie(null)}
            >
              Close
            </button>

            <div className="details-layout">

              {selectedMovie.Poster &&
                selectedMovie.Poster !== 'N/A' && (
                  <img
                    src={selectedMovie.Poster}
                    alt={selectedMovie.Title}
                    className="details-poster"
                  />
                )}

              <div className="details-info">
                <h2>{selectedMovie.Title}</h2>

                <p><strong>Year:</strong> {selectedMovie.Year}</p>
                <p><strong>Genre:</strong> {selectedMovie.Genre}</p>
                <p><strong>Director:</strong> {selectedMovie.Director}</p>
                <p><strong>Actors:</strong> {selectedMovie.Actors}</p>
                <p><strong>Runtime:</strong> {selectedMovie.Runtime}</p>
                <p><strong>Language:</strong> {selectedMovie.Language}</p>
                <p><strong>IMDb Rating:</strong> {selectedMovie.imdbRating}</p>
                <p><strong>Plot:</strong> {selectedMovie.Plot}</p>

                <button
                  className="favorite-btn"
                  onClick={() => toggleFavorite(selectedMovie)}
                >
                  {favorites[selectedMovie.imdbID]
                    ? 'Remove Favorite'
                    : 'Add Favorite'}
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      <footer>
        <p>2026 Movie Explorer | Built with React and OMDb API</p>
      </footer>

    </div>
  )
}

export default App
