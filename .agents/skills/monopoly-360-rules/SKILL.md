---
name: monopoly-360-rules
description: "Luật chơi và nền kinh tế 360mobi 32 ô (10M) cho Cờ Tỷ Phú 3D: xây theo vòng passStartCount, nhân thuê cộng dồn x2, mua lại 1.5x nâng cấp ngay, bán đứt 50% (không thế chấp, không đấu giá) và 4 điều kiện thắng đặc biệt."
---

# Monopoly 360 Rules Skill

## Trách nhiệm
- Duy trì và bảo vệ toàn bộ luật chuẩn **360mobi Cờ Tỷ Phú 32 ô** trong `src/data/maps.ts`, `src/engine/rules.ts`, `src/engine/multiplayerEngine.ts` và `src/types/game.ts`.
- Đảm bảo tính nhất quán tuyệt đối giữa 2 bản đồ Việt Nam (`vn`) và Thế Giới (`world`) cùng nền kinh tế `10M` (`10,000K`).

## Quy tắc cốt lõi (KHÔNG ĐƯỢC PHÁ VỠ)
1. **Bàn cờ 32 ô (`0..31`):** 8 cụm màu nằm gọn trên 4 cạnh (không cụm nào cắt qua 4 ô góc `0, 8, 16, 24`); 4 ô Bãi Biển tại `4, 14, 18, 25`.
2. **Kinh tế `10M` (`10,000K`):** Khởi điểm `10000` (`10M`), qua/dừng Xuất Phát `+2000` (`+2M`), Thuế `-800K`, phạt thoát Hoang Đảo `500K`. Format tiền bắt buộc dùng `formatMoney()` (`padStart(3, '0')` cho phần dư `M`).
3. **Xây theo vòng (`passStartCount`):**
   - `passStartCount === 0` (Vòng 1): tối đa **Nhà Cấp 2**.
   - `passStartCount >= 1` (Vòng 2+): mở khóa **Nhà Cấp 3** và **Kỳ Quan (Cấp 4)**.
   - Chi phí bậc thang `[0.4, 1.2, 2.0, 2.0] × price`; tiền thuê `[0.3, 1.0, 3.0, 6.4, 9.4] × price` làm tròn hàng chục `K`.
4. **Nhân hệ số thu phí cộng dồn:** Đủ cụm màu **×2 toàn bộ cụm (mọi cấp 0..4)**; Triển Lãm (ô 16) **×2**; thẻ Đội Giá **×2**.
5. **Mua lại `1.5×` & Nâng cấp ngay:** Sau khi trả tiền thuê ở ô đất đối thủ (`0..3` nhà), được mua lại với giá `Math.round((price + totalBuildCost) * 1.5)` và **mở nâng cấp ngay trong chính lượt đó**. Cấm mua lại **Kỳ Quan** (`houses === 4`) và **4 ô Bãi Biển**.
6. **Bán đứt đất (KHÔNG Thế chấp, KHÔNG Đấu giá):** `sellProperty` hoàn `50%` tổng vốn đầu tư, reset hoàn toàn về đất trống vô chủ (`ownerId: null, houses: 0, rentBoost: 1`, gỡ Triển Lãm nếu đang gắn).
7. **Thắng đặc biệt:** 3 Cụm Màu, Trọn 1 Cạnh, Đủ 4 Bãi Biển, hoặc Phá sản toàn bộ đối thủ.

## Tiêu chuẩn mã nguồn & Bảo vệ
- Mọi hàm trong `src/engine/rules.ts` phải thuần túy (pure, deterministic), không phụ thuộc React hay DOM.
- Tuyệt đối không thêm lại Đấu giá (`Auction`) hay Thế chấp (`mortgaged`).
