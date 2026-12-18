import { useEffect, useRef } from 'react';
import { FilmDirector } from './engine/director';
import './styles/cinema.css';

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    let cancelled = false;
    let director: FilmDirector | null = null;
    void FilmDirector.create(stageEl).then((d) => {
      if (cancelled) {
        d.dispose();
      } else {
        director = d;
      }
    });
    return () => {
      cancelled = true;
      director?.dispose();
    };
  }, []);

  return (
    <div id="cinema-stage" ref={stageRef} data-state="paused" data-scene="1" data-loading-phase="downloading">
      <div id="css3d-layer" data-testid="css3d-layer" />
      <canvas id="gl-canvas" data-testid="gl-canvas" />
      <div id="vignette" />
      <div id="fade-curtain">
        <span id="scene-parts-label" />
        <span id="scene-loading-label">&lt; loading next scene &gt;</span>
      </div>
      <div id="download-curtain" className="active">
        <span id="download-status-label">&lt; Downloading Film &gt;</span>
        <div className="download-progress-track">
          <div id="download-progress-fill" />
        </div>
      </div>

      {/* Top HUD */}
      <div id="top-hud">
        <div className="hud-badge">
          <span id="hud-part-label">PHẦN 1: BÙNG PHÁT &amp; SỤP ĐỔ</span>
        </div>
        <div className="hud-badge" id="hud-scene-label">
          CẢNH 1 • MỘT NGÀY BÌNH THƯỜNG
        </div>
      </div>

      {/* Center Scene Title Card */}
      <div id="scene-banner">
        <div id="scene-banner-part">PHẦN 1</div>
        <div id="scene-banner-title">CẢNH 1: MỘT NGÀY BÌNH THƯỜNG</div>
        <div id="scene-banner-loc">Đại lộ thành phố &amp; Phòng ngủ của Minh • 2029</div>
      </div>

      {/* Subtitles */}
      <div id="subtitle-box" style={{ display: 'none' }}>
        <div className="sub-pill" id="subtitle-pill" />
      </div>

      {/* Start Overlay: 3-Part Playlist Menu with 3D Covers */}
      <div id="start-overlay">
        <div className="start-kicker">PHIM HOẠT HÌNH 3D ĐIỆN ẢNH • 16:9 • 2029</div>
        <h1 className="start-title">ZONA ZERO: NGÀY TẬN THẾ</h1>
        <p className="start-sub">Chọn phần để phát trực tiếp — tự động chuyển tiếp xuyên suốt Phần 1, 2 và 3</p>

        <div id="playlist-grid">
          <button className="playlist-card" data-part="1" type="button">
            <div className="playlist-thumb-wrap">
              <img className="playlist-thumb" alt="Ảnh bìa 3D Phần 1: Bùng Phát & Sụp Đổ" />
              <span className="playlist-dur">05:00</span>
            </div>
            <div className="playlist-meta">
              <div className="playlist-title">Phần 1: Bùng Phát &amp; Sụp Đổ</div>
              <div className="playlist-desc">Cảnh 1–6 • Đại lộ thành phố, Cửa hàng tiện lợi &amp; Sân thượng</div>
            </div>
          </button>

          <button className="playlist-card" data-part="2" type="button">
            <div className="playlist-thumb-wrap">
              <img className="playlist-thumb" alt="Ảnh bìa 3D Phần 2: Bóng Tối Trong Đội Hình" />
              <span className="playlist-dur">05:00</span>
            </div>
            <div className="playlist-meta">
              <div className="playlist-title">Phần 2: Bóng Tối Trong Đội Hình</div>
              <div className="playlist-desc">Cảnh 7–12 • Cầu nối thép, Trạm Z-LAB &amp; Tuyến Metro Số 4</div>
            </div>
          </button>

          <button className="playlist-card" data-part="3" type="button">
            <div className="playlist-thumb-wrap">
              <img className="playlist-thumb" alt="Ảnh bìa 3D Phần 3: Hầm Dữ Liệu & Khu Cách Ly" />
              <span className="playlist-dur">05:00</span>
            </div>
            <div className="playlist-meta">
              <div className="playlist-title">Phần 3: Hầm Dữ Liệu &amp; Khu Cách Ly</div>
              <div className="playlist-desc">Cảnh 13–18 • Trạm Phía Nam, Hầm Dữ Liệu Gốc &amp; Sân Đáp H-01</div>
            </div>
          </button>
        </div>
      </div>

      {/* Scene Selector Drawer */}
      <div id="scene-drawer" />

      {/* Bottom Cinema Controls */}
      <div id="controls-bar">
        <div className="timeline-wrap">
          <input id="timeline-slider" type="range" min="0" max="900" step="0.1" defaultValue="0" />
        </div>
        <div className="controls-row">
          <div className="controls-left">
            <button id="btn-prev-sc" className="ctrl-btn" type="button">
              &#9198;
            </button>
            <button id="btn-play-pause" className="ctrl-btn" type="button">
              &#9654; Phát
            </button>
            <button id="btn-next-sc" className="ctrl-btn" type="button">
              &#9197; Cảnh tiếp
            </button>
            <span id="time-readout">00:00 / 15:00</span>
            <button id="btn-speed" className="ctrl-btn" type="button">
              1.0x
            </button>
          </div>
          <div className="controls-right">
            <button id="btn-playlist" className="ctrl-btn" type="button">
              Danh sách phần
            </button>
            <button id="btn-bones" className="ctrl-btn" type="button">
              Bone Rig
            </button>
            <button id="btn-scenes" className="ctrl-btn" type="button">
              18 Cảnh
            </button>
            <button id="btn-sub" className="ctrl-btn active" type="button">
              Phụ đề
            </button>
            <button id="btn-audio" className="ctrl-btn active" type="button">
              Âm thanh
            </button>
            <button id="btn-fs" className="ctrl-btn" type="button">
              Toàn màn hình
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
