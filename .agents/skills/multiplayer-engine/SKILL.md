---
name: multiplayer-engine
description: "Chơi Online không cần server riêng qua PeerJS (Host-Authoritative WebRTC) cho Cờ Tỷ Phú 3D: Tạo/Vào phòng bằng mã 6 ký tự, phòng chờ 2–4 người kết hợp Bot, đồng bộ trạng thái qua Host và tự động Reconnect bằng sessionStorage."
---

# Multiplayer Engine Skill — PeerJS Host-Authoritative

## Trách nhiệm
- Vận hành chế độ **Chơi với Người thật (Online)** hoàn toàn không cần chạy backend server riêng thông qua **`peerjs`** (WebRTC P2P với kiến trúc **Host-Authoritative**), chạy mượt trên cả nhiều tab `localhost` lẫn qua internet.
- Quản lý vòng đời phòng: **Lobby gọn** (Tạo phòng sinh mã 6 ký tự + nút Copy / Vào phòng nhập mã + tên) → **Phòng chờ 4 ghế** (chọn Map VN/TG, thêm/xóa Bot lấp ghế trống, bắt đầu ván 2–4 người) → **Trong ván đồng bộ** → **Tái đấu**.

## Kiến trúc Host-Authoritative (Bắt buộc)
1. **Host là nguồn chân lý duy nhất:**
   - Host mở Peer với ID định danh theo mã phòng (ví dụ `monopoly-360-${roomCode}`).
   - Mọi hành động của Guest (`ROLL`, `BUY`, `BUYOUT`, `UPGRADE`, `SELL`, `TRAVEL`, `TRADE`, `WORLD_CUP`, `BOOST`, `CONFIRM_CARD`, `END_TURN`, `BANKRUPT`) gửi qua `DataConnection` tới Host.
   - Host kiểm tra hợp lệ đúng lượt (`playerId === activePlayer.id`), đúng phase và đủ tiền thông qua `src/engine/multiplayerEngine.ts` + `src/engine/rules.ts`, rồi broadcast `RoomSnapshot` (`version` tăng dần) tới toàn bộ Guest.
2. **Trộn Người thật + Bot:** Trong chế độ Online, **chỉ duy nhất Host** kích hoạt `runSingleBotStep` cho các ghế Bot và phát kết quả đồng bộ cho tất cả Guest.
3. **Tự động Reconnect (`sessionStorage`):**
   - Lưu `{ role, roomCode, playerId, sessionToken, playerName, color, icon }` vào `sessionStorage`.
   - Khi Guest lỡ F5 tải lại trang, tự động mở Peer mới và gửi gói `RECONNECT` tới Host để khôi phục đúng ghế và trạng thái bàn cờ hiện tại.
   - Khi Host lỡ F5 tải lại trang, tự động khôi phục snapshot mới nhất của phòng và đăng ký lại đúng Peer ID phòng để Guest kết nối lại.

## Bảo vệ chức năng
- Chế độ offline **Chơi với Bot** hoạt động 100% độc lập, không tạo kết nối PeerJS khi chưa bấm *Chơi với Người thật*.
- Dùng chung 100% bộ luật `src/engine/rules.ts` và `src/engine/botAI.ts` để không bao giờ lệch luật giữa Offline và Online.
