---
name: board-3d-ui
description: "Đồ họa 3D Isometric Miniature World và giao diện tối giản Visual-First cho Cờ Tỷ Phú 3D: bàn cờ hình thoi xoay 45°, camera cố định, nhân vật Chibi 3D, nhà/Kỳ Quan 3D, cọc tiền 3D và cắt sạch chữ thừa."
---

# Board 3D & Minimalist UI Skill

## Trách nhiệm
- Duy trì và tinh chỉnh toàn bộ scene 3D (`src/components/board3d/`), HUD 4 góc (`GameBoardView.tsx`), bộ Modal (`ActionModals.tsx`, `TitleDeedCard.tsx`) và luồng khởi đầu (`LandingView`, `MapSelectView`, `SetupView`, `LobbyView`, `WaitingRoomView`).
- Phối hợp chặt với `ui-ux-pro-max` và [MASTER.md](../../design-system/co-ty-phu-miniature-3d/MASTER.md).

## Nguyên tắc Đồ họa 3D & UI
1. **Bàn cờ 3D hình thoi xoay 45° & Camera Isometric cố định:** Không mở xoay/pan map tự do gây rối mắt; chỉ dùng nhịp rung/zoom nhẹ khi tung xúc xắc hoặc xây Kỳ Quan (tôn trọng `prefers-reduced-motion`).
2. **Thế giới Miniature Daylight ấm áp:** Mặt bàn bản đồ giấy da, khung gỗ gụ – vàng đồng, 32 khối gạch nổi bo góc, tiểu cảnh 4 góc (cây dừa Hoang Đảo, cúp vàng Triển Lãm, máy bay Bến Xe), cọc tiền 3D 4 góc. Không dùng Dark Neon Cyberpunk.
3. **Nhân vật Chibi 3D & Công trình 4 mốc:** Nhân vật Chibi xoay hướng theo cạnh đi & nhảy từng ô mượt; 1–3 nhà đồ chơi 3D -> Mốc 4 Kỳ Quan 3D đặc trưng theo thành phố (Hà Nội, TP.HCM, Đà Nẵng, Huế, Đà Lạt, Hội An, Paris, London, New York…).
4. **Hậu cảnh 3D đồng bộ & Nút tactile:** Mọi màn hình đầu (`Landing`, `MapSelect`, `Setup`, `Lobby`, `WaitingRoom`) dùng chung `Background3DCanvas` làm mờ dịu và nút bấm nổi khối.
5. **Visual-First (Cắt sạch chữ thừa):** Chỉ giữ nhãn 1–3 từ và số rõ ràng. Không viết đoạn mô tả dài, không đặt banner hướng dẫn cố định che màn hình.

## Bảo vệ chức năng
- Không xóa hoặc ghi đè các trang đang chạy tốt (`LandingView`, `MapSelectView`, `SetupView`, `GameBoardView`, `LobbyView`, `WaitingRoomView`).
- Tối ưu hiệu năng Three.js (`dpr={[1, 2]}`, `dispose()` đầy đủ `CanvasTexture` / `BufferGeometry`).
