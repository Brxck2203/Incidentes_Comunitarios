import { useEffect, useState } from 'react';

function BlobMedia({ blob, audio, index }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (typeof Blob === 'undefined' || !(blob instanceof Blob)) {
      setUrl('');
      setFailed(true);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    setFailed(false);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);
  if (failed) return <p role="status">No fue posible visualizar una evidencia adjunta.</p>;
  if (!url) return null;
  return audio
    ? <audio controls src={url} aria-label="Nota de voz original" onError={() => setFailed(true)} />
    : <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Evidencia del incidente ${index + 1}`} onError={() => setFailed(true)} /></a>;
}

export default function Evidence({ audio, photos = [] }) {
  return <div className="evidence">
    {audio && <BlobMedia blob={audio} audio />}
    <div className="gallery">{photos.map((photo, index) => <BlobMedia key={index} blob={photo} index={index} />)}</div>
  </div>;
}
