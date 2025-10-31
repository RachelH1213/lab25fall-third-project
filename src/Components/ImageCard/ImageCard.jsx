import './ImageCard.css';

export default function ImageCard({ it, draggable=false, onDragStart, onDragOver, onDrop }) {
  return (
    <div
      className="card"
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      title={`${it.title}${it.place ? ' • ' + it.place : ''}`}
    >
      <img className="cardImg" src={it.url} alt={it.title} />
      {/* <div className="cardMeta">
        <div className="left">
          <strong className="title">{it.title}</strong>
          <span className="place">{it.place || 'Unknown place'}</span>
        </div>
        <span className={`pill ${String(it.category || 'Unknown').toLowerCase()}`}>
          {it.category || 'Unknown'}
        </span>
      </div> */}
    </div>
  );
}