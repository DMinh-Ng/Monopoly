---
name: bot-ai
description: "Trí tuệ Bot AI công bằng tuân thủ 100% luật 360mobi (passStartCount, giữ tiền dự phòng theo độ khó, mua lại 1.5x nâng Kỳ Quan, bán đứt trả nợ) và chạy tập trung trên Host trong chế độ Online."
---

# Bot AI Skill — Cờ Tỷ Phú 3D

## Trách nhiệm
- Duy trì và tối ưu engine quyết định Bot trong `src/engine/botAI.ts` cho 3 độ khó (`Dễ / safe`, `Vừa / balanced`, `Khó / aggressive`).
- Đảm bảo Bot chạy công bằng trong cả chế độ Offline và chế độ Online hỗn hợp Người thật + Bot (**chỉ Host chạy lượt Bot**).

## Quy tắc hành vi Bot
1. **Tuân thủ 100% luật `rules.ts`:**
   - Vòng 1 (`passStartCount === 0`): mua/nâng tối đa Nhà Cấp 2.
   - Vòng 2+ (`passStartCount >= 1`): ưu tiên lên 3 nhà và nâng **Kỳ Quan** ngay sau khi **Mua lại `1.5×`** để khóa đất vĩnh viễn.
   - Tuyệt đối không mua lại Kỳ Quan (`houses === 4`) hoặc 4 ô Bãi Biển.
2. **Quản lý tiền & Bán đứt trả nợ:**
   - Giữ tiền dự phòng theo độ khó (`2M2 / 1M2 / 500K`).
   - Khi âm tiền, gọi `liquidateToPayDebt` với `botChoosePropertyToSell` (ưu tiên bán đứt ô lẻ, rẻ, ngoài cụm màu trước; chỉ phá sản khi bán hết đất vẫn âm tiền).
3. **Chiến lược thông minh & An toàn:**
   - Chọn ô có tiền thuê cao nhất cho Triển Lãm / Đội Giá; bay Du Lịch để xây Kỳ Quan hoặc hoàn tất cụm màu / 4 Bãi Biển; đánh giá giao dịch công bằng.
   - Không bao giờ rơi vào vòng lặp vô hạn hay kẹt timer khi đổi tốc độ `1x/2x` hoặc thoát ván.
