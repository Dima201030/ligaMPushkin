const LEFT_FLAKES = [0, 1, 2, 3, 4, 5];
const RIGHT_FLAKES = [0, 1, 2, 3, 4];

export function WinterSnow() {
  return (
    <div className="winter-snow" aria-hidden="true">
      <div className="winter-snow-col winter-snow-col--left">
        {LEFT_FLAKES.map((index) => (
          <span key={`l-${index}`} className={`winter-flake winter-flake--l${index}`} />
        ))}
      </div>
      <div className="winter-snow-col winter-snow-col--right">
        {RIGHT_FLAKES.map((index) => (
          <span key={`r-${index}`} className={`winter-flake winter-flake--r${index}`} />
        ))}
      </div>
    </div>
  );
}
