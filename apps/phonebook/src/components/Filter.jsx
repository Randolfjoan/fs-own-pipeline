const Filter = ({ value, onChange }) => (
  <label htmlFor="filter-input" className="field card">
    <span>filter shown with:</span>
    <input
      id="filter-input"
      type="search"
      autoComplete="off"
      data-testid="filter-input"
      onChange={(event) => onChange(event.target.value)}
      value={value}
    />
  </label>
)

export default Filter
