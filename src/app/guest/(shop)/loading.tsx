export default function MenuLoading() {
  return (
    <div className="skel" role="status" aria-label="Memuat menu">
      <div className="sk h-[330px] border-b-3 border-[#bdbdbd]" />
      <div className="wrap">
        <div className="shop">
          <div>
            <div className="sk mb-3 h-[26px] w-32" />
            <ul className="menu-grid">
              {[true, false, false].map((wide, index) => (
                <li key={index} className={`card${wide ? " wide" : ""}`}>
                  <div className="photo sk" />
                  <div className="body">
                    <div className="text">
                      <div className="sk h-5 w-3/4" />
                    </div>
                    <div className="act">
                      <div className="sk h-11 w-full" />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
