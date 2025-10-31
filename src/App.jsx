import { useMemo, useRef, useState } from 'react';
import './App.css';
import ImageCard from './Components/ImageCard/ImageCard.jsx';
import rawData from './Components/data/image.json';

const REGIONS = [
  // 上排（过去/开始）- 真正放大
  { key: 'Wonder',    x: 1,  y: 2,  w: 32, h: 30, color: '#bbf7d0' },
  { key: 'First',     x: 34, y: 2,  w: 32, h: 30, color: '#bae6fd' },
  { key: 'Joy',       x: 67, y: 2,  w: 32, h: 30, color: '#fef08a' },
  
  // 中排（情感核心）
  { key: 'Growth',    x: 1,  y: 33, w: 32, h: 32, color: '#fed7aa' },
  { key: 'Solitude',  x: 34, y: 33, w: 32, h: 32, color: '#e9d5ff' },
  { key: 'Chaos',     x: 67, y: 33, w: 32, h: 32, color: '#d1d5db' },
  
  // 下排（当下/沉淀）
  { key: 'Freedom',   x: 1,  y: 66, w: 32, h: 32, color: '#a5f3fc' },
  { key: 'Reflection',x: 34, y: 66, w: 32, h: 32, color: '#7dd3fc' },
  { key: 'Bittersweet',x:67, y: 66, w: 32, h: 32, color: '#fbcfe8' },
];

function pointInRegion(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export default function App() {
  const fallbackPositions = [
    { x: 0.17, y: 0.18 }, { x: 0.50, y: 0.18 }, { x: 0.83, y: 0.18 },
    { x: 0.17, y: 0.49 }, { x: 0.50, y: 0.49 }, { x: 0.83, y: 0.49 },
    { x: 0.17, y: 0.82 }, { x: 0.50, y: 0.82 }, { x: 0.83, y: 0.82 },
  ];

  const initial = useMemo(() => {
    return rawData.map((d, i) => ({
      ...d,
      url: new URL(`./images/${d.file}`, import.meta.url).href,
      category: d.category || 'Unknown',
      pos: d.pos || fallbackPositions[i % fallbackPositions.length],
    }));
  }, []);

  const [images, setImages] = useState(initial);
  const [draggedId, setDraggedId] = useState(null);
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const mapRef = useRef(null);
  const draggingId = useRef(null);
  const fileInputRef = useRef(null);

  const onDragStart = (e, id) => {
    draggingId.current = id;
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
  };

  const onDragEnd = () => {
    setDraggedId(null);
    setHoveredRegion(null);
  };

  const onMapDragOver = (e) => { 
    e.preventDefault(); 
    e.dataTransfer.dropEffect = 'move';
    
    // 检测鼠标在哪个 region 上
    const box = mapRef.current?.getBoundingClientRect();
    if (!box) return;
    const xPct = clamp01((e.clientX - box.left) / box.width);
    const yPct = clamp01((e.clientY - box.top) / box.height);
    const px = xPct * 100, py = yPct * 100;
    const hit = REGIONS.find(r => pointInRegion(px, py, r));
    setHoveredRegion(hit ? hit.key : null);
  };

  const onMapDrop = (e) => {
    e.preventDefault();
    const id = draggingId.current ?? e.dataTransfer.getData('text/plain');
    const box = mapRef.current?.getBoundingClientRect();
    if (!box) return;
    const xPct = clamp01((e.clientX - box.left) / box.width);
    const yPct = clamp01((e.clientY - box.top) / box.height);

    const px = xPct * 100, py = yPct * 100;
    const hit = REGIONS.find(r => pointInRegion(px, py, r));
    const newCat = hit ? hit.key : 'Unknown';

    setImages(prev =>
      prev.map(it => String(it.id) === String(id)
        ? { ...it, pos: { x: xPct, y: yPct }, category: newCat }
        : it
      )
    );
    draggingId.current = null;
    setDraggedId(null);
    setHoveredRegion(null);
  };

  // 处理图片上传
  const handleUpload = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const newId = Date.now() + Math.random();
        const randomPos = fallbackPositions[Math.floor(Math.random() * fallbackPositions.length)];
        
        setImages(prev => [...prev, {
          id: newId,
          file: file.name,
          url: event.target.result,
          title: file.name.replace(/\.[^/.]+$/, ""),
          place: "Your Photo",
          category: "Unknown",
          pos: randomPos,
        }]);
      };
      reader.readAsDataURL(file);
    });

    // 重置 input
    e.target.value = '';
  };

  const imagesWithPos = images.map(it => it.pos ? it : { ...it, pos: { x: 0.5, y: 0.5 } });

  return (
    <div className="page">
      <div className="container">
        <header className="header">
          <h1>Where Does This Memory Live?</h1>
          <p className="sub">
            Not all memories exist in real places. Some live in moments of wonder, 
            feelings of chaos, or spaces of reflection. Upload your photos and place 
            them where they belong in the landscape of your life.
          </p>
          
          {/* 上传按钮 */}
          <div className="uploadSection">
            <input 
              ref={fileInputRef}
              type="file" 
              accept="image/*" 
              multiple
              onChange={handleUpload}
              style={{ display: 'none' }}
            />
            <button 
              className="uploadBtn"
              onClick={() => fileInputRef.current?.click()}
            >
              📸 Upload Your Memories
            </button>
          </div>
        </header>

        <div
          ref={mapRef}
          className="map"
          onDragOver={onMapDragOver}
          onDrop={onMapDrop}
        >
          <div className="gridBg" />
          <Regions hoveredRegion={hoveredRegion} />
          
          {/* 照片层 */}
          {imagesWithPos.map((it) => (
            <div
              key={it.id}
              className={`pin ${draggedId === it.id ? 'dragging' : ''}`}
              style={{ 
                left: `${clamp01(it.pos.x)*100}%`, 
                top: `${clamp01(it.pos.y)*100}%` 
              }}
              draggable
              onDragStart={(e) => onDragStart(e, it.id)}
              onDragEnd={onDragEnd}
              title={`${it.title}${it.place ? ' • ' + it.place : ''}`}
            >
              <ImageCard it={it} />
            </div>
          ))}

          {/* 标签层 - 永远在最上方 */}
          <div className="labelLayer">
            {REGIONS.map(r => (
              <span
                key={r.key}
                className={`regionLabel ${hoveredRegion === r.key ? 'highlighted' : ''}`}
                style={{ 
                  left: `calc(${r.x}% + 12px)`, 
                  top: `calc(${r.y}% + 8px)` 
                }}
              >
                {r.key}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Regions({ hoveredRegion }) {
  return (
    <div className="regions">
      {REGIONS.map(r => (
        <div
          key={r.key}
          className={`region ${hoveredRegion === r.key ? 'highlighted' : ''}`}
          style={{ 
            left:`${r.x}%`, 
            top:`${r.y}%`, 
            width:`${r.w}%`, 
            height:`${r.h}%`, 
            backgroundColor:r.color 
          }}
        />
      ))}
    </div>
  );
}

function clamp01(n){ return Math.min(1, Math.max(0, n)); }