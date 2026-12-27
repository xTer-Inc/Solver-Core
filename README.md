# ⚡ Solver Core

> **Tiện ích mở rộng tự động hóa & hỗ trợ giải bài tập thông minh trên LMS DUT, LMS DES UDN, Azota, GDQP-DHDN & CBCC (Open edX) bằng AI (Gemini / OpenAI / Anthropic).**

[![Version](https://img.shields.io/badge/version-3.3.4-blue.svg?style=flat-square)](https://github.com/)
[![Platform](https://img.shields.io/badge/platform-LMS%20DUT%20%7C%20LMS%20DES%20%7C%20Azota%20%7C%20GDQP--DHDN%20%7C%20CBCC%20Open%20edX-orange.svg?style=flat-square)](https://github.com/)
[![License](https://img.shields.io/badge/license-MIT-green.svg?style=flat-square)](https://github.com/)

**Solver Core** là tiện ích mở rộng (Browser Extension) giúp tự động phân tích, xử lý và chọn/sửa đáp án bài tập trên các nền tảng **LMS DUT**, **LMS DES UDN (`daotao.des.udn.vn`)**, **Azota**, **GDQP-DHDN (`bun04.github.io/GDQP-DHDN/`)** và **CBCC Open edX (`cbcc.binhdanhocvuso.gov.vn`)**.

---

## 📑 Mục lục

- [Thông tin bản cập nhật v3.3.4](#-thông-tin-bản-cập-nhật-v334)
- [Cấu trúc thư mục Extension](#-cấu-trúc-thư-mục-extension)
- [Hướng dẫn cài đặt (3 bước)](#-hướng-dẫn-cài-đặt-3-bước)
- [Cấu hình & Sử dụng](#-cấu-hình--sử-dụng)
- [Lưu ý & Khắc phục sự cố](#-lưu-ý--khắc-phục-sự-cố)
- [Bảo mật & Quyền riêng tư](#-bảo-mật--quyền-riêng-tư)
- [Bản quyền & Điều khoản sử dụng](#-bản-quyền--điều-khoản-sử-dụng)

---

## 🆕 Thông tin bản cập nhật v3.3.4

### 🏛️ 1. Hỗ trợ CBCC Open edX (`cbcc.binhdanhocvuso.gov.vn`)
* **Tự động chọn & gửi bài:** Quét các khối câu hỏi `.problems-wrapper`, gọi AI chọn đáp án (hỗ trợ cả câu 1 đáp án và nhiều đáp án) rồi tự động nhấn nút **Gửi (`Submit`)**.
* **Tự sửa khi trả lời sai:** Sau khi gửi, nếu hệ thống báo **Sai (`Incorrect`)**, extension sẽ tự động nhấn **Xem đáp án (`Show answer`)**, đọc đáp án đúng từ hệ thống (hoặc gửi gợi ý lại cho AI), chọn lại đáp án đúng và tự động **Gửi lại**.
* **Khóa câu đúng:** Nếu câu hỏi đã báo **Đúng (`Correct`)**, tool tự động đánh dấu hoàn thành và bỏ qua.

### ⌨️ 2. Phím tắt bật/tắt nhanh tùy chỉnh (Mặc định: `Ctrl + Q`)
* **Bật/tắt tức thì:** Nhấn **`Ctrl + Q`** ngay trên trang bài tập để bật hoặc tạm tắt toàn bộ extension (`ĐANG BẬT` / `ĐANG TẮT`) mà không cần mở popup.
* **Tự đổi phím tắt theo ý muốn:** Mở popup **Solver Core**, bấm vào ô **Phím tắt bật/tắt** (mặc định hiển thị `Ctrl+Q`), sau đó **nhấn bất kỳ tổ hợp phím nào** (ví dụ `Alt+S`, `Ctrl+Shift+X`, `F8`,...) — hệ thống sẽ tự ghi nhận tổ hợp phím mới. Nhấn **LƯU CẤU HÌNH** để đồng bộ ngay cho tất cả các tab.

### 🕵️ 3. Chế độ tự chọn — Sửa câu sai ẩn (`manualMode`)
* Khi bật công tắc **Chế độ tự chọn (Sửa câu sai ẩn)**:
  * Hai thanh trượt thời gian (**Chờ chọn đáp án** và **Chờ chuyển câu - Next**) tự động **bị khóa** để bạn thao tác thủ công hoàn toàn.
  * Extension **không tự quét hàng loạt, không tự tick câu chưa làm, không tự bấm Next** và **không hiển thị thông báo đè lên web**.
  * Chỉ khi bạn tự click chọn một đáp án bất kỳ (dù đúng hay sai), tool mới âm thầm gọi API AI kiểm tra: chọn đúng thì giữ nguyên, chọn sai thì tự động chuyển ngay sang đáp án đúng với tốc độ phản hồi nhanh.

### 🌐 4. Hỗ trợ đa nền tảng
* **LMS DUT** (`lms.dut.udn.vn`)
* **LMS DES UDN** (`daotao.des.udn.vn`)
* **Azota** (`*.azota.vn`)
* **GDQP-DHDN** (`bun04.github.io/GDQP-DHDN/`)
* **CBCC Open edX** (`cbcc.binhdanhocvuso.gov.vn`)

---

## 📁 Cấu trúc thư mục Extension

```text
Solver-Core/
├── manifest.json
├── background.js
├── ai_bridge.js
├── stealth.js
├── inject.js
├── content_lms.js
├── content_azota.js
├── content_gdqp.js
├── content_openedx.js
├── popup.html
├── popup.js
├── icon.png
└── README.md
