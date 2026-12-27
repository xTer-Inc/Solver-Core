# ⚡ Solver Core

> **Tiện ích mở rộng tự động hóa & hỗ trợ giải bài tập thông minh trên LMS DUT (`quiz-secure-window`), LMS DES UDN, Azota, GDQP-DHDN & CBCC (Open edX) bằng AI (Gemini / OpenAI / Anthropic).**

[![Version](https://img.shields.io/badge/version-3.3.7-blue.svg?style=flat-square)](https://github.com/)
[![Platform](https://img.shields.io/badge/platform-LMS%20DUT%20%7C%20LMS%20DES%20%7C%20Azota%20%7C%20GDQP--DHDN%20%7C%20CBCC%20Open%20edX-orange.svg?style=flat-square)](https://github.com/)
[![License](https://img.shields.io/badge/license-MIT-green.svg?style=flat-square)](https://github.com/)

**Solver Core** là tiện ích mở rộng (Browser Extension) giúp tự động phân tích, xử lý và chọn/sửa đáp án bài tập trên các nền tảng **LMS DUT (`lms.dut.udn.vn`)**, **LMS DES UDN (`daotao.des.udn.vn`)**, **Azota (`*.azota.vn`)**, **GDQP-DHDN (`bun04.github.io/GDQP-DHDN/`)** và **CBCC Open edX (`cbcc.binhdanhocvuso.gov.vn`)**.

---

## 📑 Mục lục

- [Thông tin bản cập nhật v3.3.7](#-thông-tin-bản-cập-nhật-v337)
- [Cấu trúc thư mục Extension](#-cấu-trúc-thư-mục-extension)
- [Hướng dẫn cài đặt (3 bước)](#-hướng-dẫn-cài-đặt-3-bước)
- [Cấu hình & Sử dụng](#-cấu-hình--sử-dụng)
- [Lưu ý & Khắc phục sự cố](#-lưu-ý--khắc-phục-sự-cố)
- [Bảo mật & Quyền riêng tư](#-bảo-mật--quyền-riêng-tư)
- [Bản quyền & Điều khoản sử dụng](#-bản-quyền--điều-khoản-sử-dụng)

---

## 🆕 Thông tin bản cập nhật v3.3.7

### 🛡️ 1. Tối ưu `quiz-secure-window` & Chống quét chuyển tab (`MAIN world`)
* **Chuyển `stealth.js` sang `world: "MAIN"`:** Khóa trực tiếp `document.hidden`, `document.visibilityState`, `document.hasFocus()` và chặn toàn bộ các listener kiểm tra chuyển tab / mất focus (`visibilitychange`, `blur`, `focusout`, `pagehide`, `fullscreenchange`).
* **Hoạt động ngầm 100% trong cửa sổ pop-up bảo mật:** Tự động nạp và chạy trên cửa sổ `quiz-secure-window` của Moodle (dù thanh tab và nút `+` bị ẩn), không chèn giao diện hay thông báo đè lên bài thi.
* **Mở khóa thao tác cơ bản:** Tự động cho phép chuột phải, copy và bôi đen văn bản khi bị script bảo mật cơ bản của Moodle hạn chế.

### 🏛️ 2. Nâng cấp CBCC Open edX (`cbcc.binhdanhocvuso.gov.vn`)
* **Bắt mốc `invideoquiz_v2` & tự nhảy câu hỏi:** Tự động phát hiện mốc giây câu hỏi trong video, tua đến trước mốc để kích hoạt câu hỏi, giải & gửi bài, sau đó chuyển bài tiếp theo.
* **Chống lặp (No-loop):** Khóa câu hỏi theo `problemId` (`Set<string>`) thay vì DOM element để không bị làm lại khi Open edX re-render HTML.
* **Bỏ qua câu đã làm:** Quét thấy câu hỏi đã có điểm, `data-attempts-used > 0`, `input.submitted` hoặc nút `Gửi` bị khóa sẽ bỏ qua ngay để chuyển sang câu/bài tiếp theo.
* **Tự sửa câu sai 1 lần:** Nếu vừa gửi mà báo sai, tự động nhấn **Xem đáp án**, đọc class `.choicegroup_correct`, chọn lại đáp án đúng và gửi lại.

### ⌨️ 3. Phím tắt bật/tắt nhanh tùy chỉnh (Mặc định: `Ctrl + Q`)
* **Bật/tắt tức thì:** Nhấn **`Ctrl + Q`** ngay trong cửa sổ bài tập (kể cả khi `quiz-secure-window` ẩn biểu tượng extension) để bật/tắt nhanh mà không cần mở popup.
* **Tự đổi phím tắt:** Mở popup **Solver Core**, bấm vào ô **Phím tắt bật/tắt** để ghi nhận tổ hợp phím mới, sau đó nhấn **LƯU CẤU HÌNH**.

### 🕵️ 4. Chế độ tự chọn — Sửa câu sai ẩn (`manualMode`)
* Không tự quét hàng loạt, không tự tick câu chưa làm, không tự bấm Next và không hiện thông báo đè lên web.
* Chỉ khi bạn tự click chọn một đáp án bất kỳ, tool mới âm thầm gọi API kiểm tra: đúng thì giữ nguyên, sai thì tự động chuyển ngay sang đáp án đúng.

### 🌐 5. Hỗ trợ đa nền tảng
* **LMS DUT** (`lms.dut.udn.vn`) — bao gồm chế độ `quiz-secure-window`
* **LMS DES UDN** (`daotao.des.udn.vn`)
* **Azota** (`*.azota.vn`)
* **GDQP-DHDN** (`bun04.github.io/GDQP-DHDN/`)
* **CBCC Open edX** (`cbcc.binhdanhocvuso.gov.vn`)

---

## 📁 Cấu trúc thư mục Extension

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

---

## 🚀 Hướng dẫn cài đặt (3 bước)

1. Mở trình duyệt và truy cập:
   * **Chrome:** `chrome://extensions/`
   * **Edge:** `edge://extensions/`
2. Bật **Chế độ nhà phát triển (Developer Mode)** ở góc trên bên phải.
3. Nhấn **Tải tiện ích đã giải nén (Load unpacked)** và chọn thư mục `Solver-Core` (hoặc bấm **Reload** nếu đã cài trước đó).

---

## ⚙️ Cấu hình & Sử dụng

1. Nhấp vào biểu tượng **Solver Core** trên cửa sổ trình duyệt chính (trước khi mở `quiz-secure-window`).
2. Kiểm tra **Trạng thái** (`ĐANG BẬT` / `ĐANG TẮT`) và tùy chỉnh **Phím tắt bật/tắt** (mặc định `Ctrl+Q`).
3. Chọn **API Provider** (`Google Gemini`, `OpenAI`, hoặc `Anthropic Claude`), dán **API Key** và nhập tên **Model** (khuyến nghị `gemini-3.1-flash-lite` để tối ưu hạn mức miễn phí).
4. Tùy chọn chế độ hoạt động:
   * Bật **Chế độ tự chọn (Sửa câu sai ẩn)** nếu muốn tự làm bài và chỉ để tool sửa lại các câu click sai.
   * Hoặc tắt chế độ này để dùng chế độ tự động giải kèm chỉnh thời gian **Chờ chọn đáp án** và **Chờ chuyển câu - Next**.
5. Nhấn **TEST KẾT NỐI** để kiểm tra API, sau đó nhấn **LƯU CẤU HÌNH**.

---

## ⚠️ Lưu ý & Khắc phục sự cố

* **Khuyến nghị Model:** Ưu tiên dùng **`gemini-3.1-flash-lite`** hoặc **`gemini-3.5-flash-lite`** để có hạn mức RPM/Token cao nhất.
* **Sử dụng trong `quiz-secure-window`:** Cấu hình sẵn API Key & chế độ ở cửa sổ trình duyệt chính trước khi bấm "Bắt đầu kiểm tra"; khi đã vào cửa sổ pop-up, dùng phím tắt **`Ctrl + Q`** để bật/tắt.
* **Tool dừng khi lỗi API:** Thường do chạm giới hạn Rate Limit hoặc mất mạng. Hãy thử đổi Model hoặc thay API Key mới.
* **Extension không chạy sau khi cập nhật:** Vào `chrome://extensions/` hoặc `edge://extensions/` nhấn **Reload**, sau đó tải lại (`F5`) trang bài tập.

---

## 🔒 Bảo mật & Quyền riêng tư

* API Key và toàn bộ cấu hình được lưu cục bộ trên trình duyệt của bạn thông qua `chrome.storage.sync`.
* Dữ liệu câu hỏi chỉ được gửi trực tiếp tới endpoint AI Provider bạn đã chọn (Google Gemini / OpenAI / Anthropic), không đi qua máy chủ trung gian.

---

## 📜 Bản quyền & Điều khoản sử dụng

* **Ý tưởng & Phát triển bởi:** **Hung Nguyen** (`xTer-Inc`).
* **Giấy phép:** Phát hành theo giấy phép **MIT License**.
* **Mục đích sử dụng:** Hỗ trợ học tập, nghiên cứu công nghệ và thử nghiệm tự động hóa trình duyệt.
