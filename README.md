<p align="center">
  <img src="icon.png" alt="Solver Core Logo" width="110" height="110" style="border-radius: 24px;" />
</p>

<h1 align="center">⚡ Solver Core V3</h1>

<p align="center">
  <strong>Tiện ích mở rộng tự động hóa &amp; hỗ trợ giải bài tập thông minh trên LMS DUT (thường &amp; <code>quiz-secure-window</code>), LMS DES UDN, Azota, GDQP-DHDN &amp; CBCC (Open edX) bằng AI.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.105-blue.svg?style=flat-square" alt="Version" />
  <img src="https://img.shields.io/badge/platform-LMS%20DUT%20%7C%20LMS%20DES%20%7C%20Azota%20%7C%20GDQP--DHDN%20%7C%20CBCC%20Open%20edX-orange.svg?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/license-MIT-green.svg?style=flat-square" alt="License" />
</p>

---

## 📑 Mục lục

- [Thông tin bản cập nhật v1.0.105](#-thông-tin-bản-cập-nhật-v10105)
- [Cấu trúc thư mục Extension](#-cấu-trúc-thư-mục-extension)
- [Hướng dẫn cài đặt (3 bước)](#-hướng-dẫn-cài-đặt-3-bước)
- [Cấu hình & Sử dụng](#-cấu-hình--sử-dụng)
- [Lưu ý & Khắc phục sự cố](#-lưu-ý--khắc-phục-sự-cố)
- [Bảo mật & Quyền riêng tư](#-bảo-mật--quyền-riêng-tư)
- [Bản quyền & Điều khoản sử dụng](#-bản-quyền--điều-khoản-sử-dụng)

---

## 🆕 Thông tin bản cập nhật v1.0.105

### 🔧 1. Sửa lỗi Popup & Giao diện mới (`icon.png`)
* **Sửa nút `TEST KẾT NỐI`:** Gọi trực tiếp qua `background.js` và hiển thị rõ **`OK (2 + 2 = 4)`** khi API hoạt động hoặc báo chi tiết lỗi nếu sai Key / Model / Limit.
* **Sửa lỗi lưu cấu hình & thanh trượt thời gian:** Lắng nghe đồng thời `input` / `change` cho cả 2 thanh trượt (`answerDelay`, `nextDelay`), lưu thẳng vào `chrome.storage.sync` và đồng bộ sang toàn bộ tab.
* **Giao diện mới:** Bổ sung logo **`icon.png`** bo tròn 4 góc kiểu iOS và dòng phiên bản nhỏ **`v1.0.105`** dưới tiêu đề **Solver Core V3** (đồng bộ làm icon extension).

### 🛡️ 2. Tối ưu LMS DUT (Cả dạng thường & `quiz-secure-window` / trang không có nút Next)
* **Chuyển `stealth.js` sang `world: "MAIN"`:** Khóa trực tiếp `document.hidden`, `document.visibilityState`, `document.hasFocus()` và chặn toàn bộ listener theo dõi chuyển tab / mất focus (`visibilitychange`, `blur`, `focusout`, `pagehide`, `fullscreenchange`).
* **Hỗ trợ cả trang quiz không có nút chuyển trang:** Tự động giải toàn bộ câu hỏi trên trang hiện tại và dừng sạch nếu không có nút **Trang tiếp** (tuyệt đối không tự bấm nút nộp bài cuối).
* **Hoạt động ngầm 100% trong `quiz-secure-window`:** Mở khóa thao tác chuột phải, copy và bôi đen cơ bản; giữ phím tắt **`Ctrl + Q`** để bật/tắt tức thì ngay cả khi thanh công cụ bị ẩn.

### 🏛️ 3. CBCC Open edX (`cbcc.binhdanhocvuso.gov.vn`)
* Bắt mốc `invideoquiz_v2`, tự tua tới trước mốc câu hỏi, chống lặp theo `problemId`, bỏ qua câu đã làm và tự sửa câu sai 1 lần bằng nút **Xem đáp án**.

### ⌨️ 4. Phím tắt & Chế độ tự chọn (`manualMode`)
* Nhấn **`Ctrl + Q`** (hoặc phím tự đặt) để bật/tắt nhanh.
* Bật **Chế độ tự chọn (Sửa câu sai ẩn)** để tự làm bài và chỉ để tool âm thầm kiểm tra/chuyển đáp án đúng khi click sai.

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

1. Nhấp vào biểu tượng **Solver Core V3** trên cửa sổ trình duyệt chính (trước khi mở `quiz-secure-window`).
2. Kiểm tra **Trạng thái** (`ĐANG BẬT` / `ĐANG TẮT`) và tùy chỉnh **Phím tắt bật/tắt** (mặc định `Ctrl+Q`).
3. Chọn **API Provider** (`Google Gemini`, `OpenAI`, hoặc `Anthropic Claude`), dán **API Key** và nhập tên **Model** (khuyến nghị `gemini-3.1-flash-lite`).
4. Kéo thanh trượt chỉnh thời gian **Chờ chọn đáp án** / **Chờ chuyển câu (Next)** hoặc bật **Chế độ tự chọn (Sửa câu sai ẩn)**.
5. Nhấn **TEST KẾT NỐI** (sẽ hiện **`OK (2 + 2 = 4)`** nếu thành công), sau đó nhấn **LƯU CẤU HÌNH**.

---

## ⚠️ Lưu ý & Khắc phục sự cố

* **Khuyến nghị Model:** Ưu tiên dùng **`gemini-3.1-flash-lite`** hoặc **`gemini-3.5-flash-lite`** để có hạn mức RPM/Token cao nhất.
* **Sử dụng trong `quiz-secure-window`:** Cấu hình sẵn API Key & chế độ ở cửa sổ chính trước khi bấm "Bắt đầu kiểm tra"; khi vào cửa sổ pop-up, dùng phím tắt **`Ctrl + Q`** để bật/tắt.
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
