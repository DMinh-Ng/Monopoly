---
name: game-qa
description: "Quy trình kiểm thử tự động và trực quan cho Cờ Tỷ Phú 3D: Vitest (rules, botAI, multiplayer), TypeScript strict check, Vite production build và test trình duyệt localhost (1280×800) cho cả chế độ Bot lẫn 2 tab ghép phòng Online."
---

# Game QA Skill — Cờ Tỷ Phú 3D

## Trách nhiệm
- Bảo vệ chất lượng mã nguồn, luật chơi, AI Bot, đồng bộ Online PeerJS và trải nghiệm 3D sau mỗi đợt nâng cấp lớn.

## Quy trình kiểm chứng bắt buộc
1. **Unit & Integration Tests:** Chạy `npm.cmd test` (`vitest run`) xác nhận 100% test đạt (`rules.test.ts`, `botAI.test.ts`, `multiplayer.test.ts`).
2. **TypeScript Strict Check:** Chạy `npx.cmd tsc -p tsconfig.app.json --noEmit` đạt **0 lỗi**.
3. **Production Build:** Chạy `npm.cmd run build` (`tsc -b && vite build`) thành công sạch sẽ.
4. **Kiểm thử Trình duyệt (`http://localhost:5173/`, `1280×800`):**
   - Test luồng Offline **Chơi với Bot** (Trang chủ → Chọn Map → Setup → Vào bàn → Tung xúc xắc → Mua/Bán đất).
   - Test luồng Online **PeerJS 2 Tab** (Tab 1 Tạo phòng + Thêm Bot → Tab 2 nhập Mã phòng vào cùng phòng → Host bắt đầu ván → Đồng bộ tung xúc xắc giữa 2 tab & F5 Reconnect).
   - Xác nhận **0 lỗi console JS** và **0 lỗi WebGL**.

## Quy tắc bảo vệ
- Không bao giờ xóa hoặc hạ tiêu chuẩn các bài test kiểm tra hồi quy (`passStartCount`, `formatMoney`, `sellProperty`, khóa mua lại Kỳ Quan/Bãi Biển, chặn đi sai lượt Online).
- Tạo Git checkpoint commit trước các đợt refactor lớn để luôn có thể rollback an toàn.
