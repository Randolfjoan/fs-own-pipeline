const Filter = ({ value, onChange }) => (
  <label className="field card">
    <span>filter shown with:</span>
    <input
      data-testid="filter-input"
      onChange={(event) => onChange(event.target.value)}
      value={value}
    />
  </label>
)

export default Filter
