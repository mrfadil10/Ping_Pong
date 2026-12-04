import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch, faTimes } from '@fortawesome/free-solid-svg-icons';
import './searchBar.css';

const SearchBar = ({ value = '', onChange, onFocus, onSubmit, onClear }) => {
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && onSubmit) {
      event.preventDefault();
      onSubmit(value);
    }
  };

  return (
    <div className="search-card">
      <button
        type="button"
        className="search-picture-container"
        onClick={() => onSubmit && onSubmit(value)}
        aria-label="Search player"
      >
        <FontAwesomeIcon icon={faSearch} className="search-picture" />
      </button>
      <div className="search-info">
        <input
          type="text"
          placeholder="Search friend or username..."
          value={value}
          onFocus={onFocus}
          onChange={(e) => onChange && onChange(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
      {value && (
        <button
          type="button"
          className="search-clear-btn"
          onClick={() => onClear && onClear()}
          aria-label="Clear search"
        >
          <FontAwesomeIcon icon={faTimes} />
        </button>
      )}
    </div>
  );
};

export default SearchBar;