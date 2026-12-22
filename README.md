# ⚡ Solver Core

> **Tiện ích mở rộng tự động hóa & hỗ trợ giải bài tập thông minh trên LMS DUT, LMS DES UDN, Azota & GDQP-DHDN bằng AI (Gemini / OpenAI / Anthropic).**

[![Version](https://img.shields.io/badge/version-3.3.3-blue.svg?style=flat-square)](https://github.com/)
[![Platform](https://img.shields.io/badge/platform-LMS%20DUT%20%7C%20LMS%20DES%20%7C%20Azota%20%7C%20GDQP--DHDN-orange.svg?style=flat-square)](https://github.com/)
[![License](https://img.shields.io/badge/license-MIT-green.svg?style=flat-square)](https://github.com/)

**Solver Core** là tiện ích mở rộng (Browser Extension) giúp tự động phân tích, xử lý và chọn/sửa đáp án bài tập trên nền tảng **LMS DUT**, **LMS DES UDN (`daotao.des.udn.vn`)**, **Azota** và **GDQP-DHDN (`bun04.github.io/GDQP-DHDN/`)**.

---

## 🆕 Thông tin bản cập nhật v3.3.3

### ⌨️ 1. Phím tắt bật/tắt nhanh tùy chỉnh (Mặc định: `Ctrl + Q`)
* **Bật/tắt tức thì:** Nhấn **`Ctrl + Q`** ngay trên trang bài tập để bật hoặc tạm tắt toàn bộ extension (`ĐANG BẬT` / `ĐANG TẮT`) mà không cần mở popup.
* **Tự đổi phím tắt theo ý muốn:** Mở popup **Solver Core**, bấm vào ô **Phím tắt bật/tắt** (mặc định hiển thị `Ctrl+Q`), sau đó **nhấn bất kỳ tổ hợp phím nào** (ví dụ `Alt+S`, `Ctrl+Shift+X`, `F8`,...) — hệ thống sẽ tự ghi nhận tổ hợp phím mới. Nhấn **LƯU CẤU HÌNH** để đồng bộ ngay cho tất cả các tab.

### 🕵️ 2. Chế độ tự chọn — Sửa câu sai ẩn (`manualMode`)
* Khi bật công tắc **Chế độ tự chọn (Sửa câu sai ẩn)**:
  * Hai thanh trượt thời gian (**Chờ chọn đáp án** và **Chờ chuyển câu - Next**) tự động **bị khóa** để bạn thao tác thủ công hoàn toàn.
  * Extension **không tự quét hàng loạt, không tự tick câu chưa làm, không tự bấm Next** và **không hiển thị thông báo đè lên web**.
  * Chỉ khi bạn tự click chọn một đáp án bất kỳ (dù đúng hay sai), tool mới âm thầm gọi API AI kiểm tra: chọn đúng thì giữ nguyên, chọn sai thì tự động chuyển ngay sang đáp án đúng với tốc độ phản hồi nhanh.

### 🌐 3. Hỗ trợ đa nền tảng
* **LMS DUT** (`lms.dut.udn.vn`)
* **LMS DES UDN** (`daotao.des.udn.vn`)
* **Azota** (`*.azota.vn`)
* **GDQP-DHDN** (`bun04.github.io/GDQP-DHDN/`)

---

## 🚀 Hướng dẫn cài đặt (3 bước)

1. Mở trình duyệt và truy cập:
   * **Chrome:** `chrome://extensions/`
   * **Edge:** `edge://extensions/`
2. Bật **Chế độ nhà phát triển (Developer Mode)** ở góc trên bên phải.
3. Nhấn **Tải tiện ích đã giải nén (Load unpacked)** và chọn thư mục `Solver-Core` (hoặc bấm **Reload** nếu đã cài trước đó).

---

## ⚙️ Cấu hình & Sử dụng

1. Nhấp vào biểu tượng **Solver Core** trên thanh công cụ trình duyệt.
2. Kiểm tra **Trạng thái** (`ĐANG BẬT` / `ĐANG TẮT`) và tùy chỉnh **Phím tắt bật/tắt** (mặc định `Ctrl+Q`).
3. Chọn **API Provider** (`Google Gemini`, `OpenAI`, hoặc `Anthropic Claude`), dán **API Key** và nhập tên **Model** (khuyến nghị `gemini-3.1-flash-lite` để tối ưu hạn mức miễn phí).
4. Tùy chọn:
   * Bật **Chế độ tự chọn (Sửa câu sai ẩn)** nếu muốn tự làm bài và chỉ để tool sửa lại các câu click sai.
   * Hoặc tắt chế độ này để dùng chế độ tự động giải kèm chỉnh thời gian **Chờ chọn đáp án** và **Chờ chuyển câu - Next**.
5. Nhấn **TEST KẾT NỐI** để kiểm tra API, sau đó nhấn **LƯU CẤU HÌNH**.

---

## 📜 Bản quyền & Điều khoản sử dụng

* **Ý tưởng & Phát triển bởi:** **Hung Nguyen** (`xTer-Inc`).
* **Mục đích sử dụng:** Hỗ trợ học tập, nghiên cứu công nghệ và thử nghiệm tự động hóa trình duyệt.
