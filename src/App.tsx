import React, { useState, useRef, useEffect } from 'react';
import './App.css';

type Stage = 'upload' | 'cartoonifying' | 'masking' | 'dress' | 'dressing';

const CLOTHES_OPTIONS = [
  { id: '1', prompt: 'wearing a pink summer dress', name: 'Pink Dress' },
  { id: '2', prompt: 'wearing a cool denim jacket and jeans', name: 'Denim Outfit' },
  { id: '3', prompt: 'wearing a yellow t-shirt and blue shorts', name: 'Summer Shorts' },
  { id: '4', prompt: 'wearing a formal suit', name: 'Formal Suit' },
  { id: '5', prompt: 'wearing a floral skirt and white top', name: 'Floral Skirt' },
];

function App() {
  const [stage, setStage] = useState<Stage>('upload');
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [cartoonImg, setCartoonImg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [maskDataUrl, setMaskDataUrl] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setOriginalFile(file);
      cartoonify(file);
    }
  };

  const cartoonify = async (file: File) => {
    setStage('cartoonifying');
    setError(null);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const response = await fetch('http://localhost:3001/api/cartoonify', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      console.log('Cartoonify Result Received:', data.image.substring(0, 50) + '...');
      setCartoonImg(data.image);
      setStage('masking');
    } catch (err: any) {
      setError(err.message || 'Failed to cartoonify');
      setStage('upload');
    }
  };

  useEffect(() => {
    if (stage === 'masking' && cartoonImg && canvasRef.current && imgRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = imgRef.current;
      
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        if (ctx) {
           // Fill with black (unmasked)
           ctx.fillStyle = 'black';
           ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      };
    }
  }, [stage, cartoonImg]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    draw(e);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    if (canvasRef.current) {
        const canvas = canvasRef.current;
        // Invert the mask for Imagen. Usually white = area to edit, black = keep.
        // Our canvas is black, and we draw white.
        setMaskDataUrl(canvas.toDataURL('image/png'));
    }
  };

  const clearMask = () => {
    if (canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = 'black';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            setMaskDataUrl(canvas.toDataURL('image/png'));
        }
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const x = (clientX - rect.left) * (canvas.width / rect.width);
    const y = (clientY - rect.top) * (canvas.height / rect.height);

    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
  };

  const applyClothes = async (prompt: string) => {
    if (!cartoonImg || !maskDataUrl) {
       alert("Please draw a mask over the clothing area first!");
       return;
    }
    setStage('dressing');
    setError(null);

    // Convert base64 back to blob for FormData
    const imgBlob = await fetch(cartoonImg).then(res => res.blob());
    const maskBlob = await fetch(maskDataUrl).then(res => res.blob());

    const formData = new FormData();
    formData.append('image', imgBlob, 'image.png');
    formData.append('mask', maskBlob, 'mask.png');
    formData.append('prompt', prompt);

    try {
      const response = await fetch('http://localhost:3001/api/dress', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      setCartoonImg(data.image); // Update the image with new clothes
      setStage('masking'); // Go back to masking in case they want to edit again
    } catch (err: any) {
      setError(err.message || 'Failed to apply clothes');
      setStage('masking');
    }
  };

  const reset = () => {
    setStage('upload');
    setOriginalFile(null);
    setCartoonImg(null);
    setMaskDataUrl(null);
    setError(null);
  };

  return (
    <div className="game-container">
      <header>
        <h1>Get Melody Ready for School</h1>
        <button onClick={reset} className="reset-btn">Reset</button>
      </header>

      <main>
        {error && <div className="error-banner">Error: {error}</div>}

        {stage === 'upload' && (
          <div className="upload-section">
            <h2>Step 1: Upload a Photo</h2>
            <p>We will use Imagen to create a cartoon character!</p>
            <label className="upload-btn large">
              Choose Image
              <input type="file" onChange={handleImageUpload} accept="image/*" style={{ display: 'none' }} />
            </label>
          </div>
        )}

        {(stage === 'cartoonifying' || stage === 'dressing') && (
          <div className="loading-section">
            <h2>{stage === 'cartoonifying' ? 'Creating Cartoon Character...' : 'Applying new clothes...'}</h2>
            <div className="spinner"></div>
            <p>Calling Google Cloud Imagen API...</p>
          </div>
        )}

        {stage === 'masking' && cartoonImg && (
          <div className="masking-stage">
            <div className="canvas-container">
               <h2>Step 2: Draw over the clothes</h2>
               <div className="mask-controls">
                 <p>Paint the area you want to replace, then select an outfit.</p>
                 <button onClick={clearMask} className="clear-btn">Clear Brush</button>
               </div>
               <div style={{ position: 'relative', display: 'inline-block' }}>
                 <img 
                   ref={imgRef}
                   src={cartoonImg} 
                   alt="Cartoon" 
                   style={{ display: 'block', maxWidth: '400px', borderRadius: '10px' }} 
                 />
                 <canvas
                   ref={canvasRef}
                   onMouseDown={startDrawing}
                   onMouseUp={stopDrawing}
                   onMouseOut={stopDrawing}
                   onMouseMove={draw}
                   onTouchStart={startDrawing}
                   onTouchEnd={stopDrawing}
                   onTouchMove={draw}
                   style={{
                     position: 'absolute',
                     top: 0,
                     left: 0,
                     width: '100%',
                     height: '100%',
                     cursor: 'crosshair',
                     opacity: 0.5,
                     mixBlendMode: 'screen',
                     borderRadius: '10px'
                   }}
                 />
               </div>
            </div>
            
            <aside className="wardrobe">
              <h2>Select Outfit</h2>
              <div className="items-grid">
                {CLOTHES_OPTIONS.map(opt => (
                  <button 
                    key={opt.id} 
                    className="item-btn"
                    onClick={() => applyClothes(opt.prompt)}
                  >
                    {opt.name}
                  </button>
                ))}
              </div>
            </aside>
          </div>
        )}

      </main>
    </div>
  );
}

export default App;
