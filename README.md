# ⚡ Solver Core

> **Tiện ích mở rộng tự động hóa & hỗ trợ giải bài tập thông minh trên LMS DUT, LMS DES UDN, Azota & GDQP-DHDN bằng AI (Gemini / OpenAI / Anthropic).**

[![Version](https://img.shields.io/badge/version-3.3.2-blue.svg?style=flat-square)](https://github.com/) [![Platform](https://img.shields.io/badge/platform-LMS%20DUT%20%7C%20LMS%20DES%20%7C%20Azota%20%7C%20GDQP--DHDN-orange.svg?style=flat-square)](https://github.com/) [![License](https://img.shields.io/badge/license-MIT-green.svg?style=flat-square)](https://github.com/)

**Solver Core** là tiện ích mở rộng (Browser Extension) giúp tự động phân tích, kiểm tra và chọn đáp án bài tập trên các nền tảng **LMS DUT**, **LMS DES UDN (`daotao.des.udn.vn`)**, **Azota** và **GDQP-DHDN (`bun04.github.io/GDQP-DHDN/`)**. Dự án tích hợp các API mô hình ngôn ngữ lớn tiên tiến (Google Gemini, OpenAI, Anthropic Claude) nhằm tối ưu hóa độ chính xác và linh hoạt theo nhu cầu sử dụng.

---

## 🆕 Thông tin bản cập nhật v3.3.2

Phiên bản **v3.3.2** bổ sung **Chế độ tự chọn (Sửa câu sai ẩn)** bên cạnh việc mở rộng hỗ trợ trang web tĩnh **GDQP-DHDN**:

### 🕵️ 1. Chế độ tự chọn — Sửa đáp án sai chạy ẩn (Manual Intercept Mode)

* **Bật/Tắt linh hoạt:** Tích hợp công tắc **Chế độ tự chọn (Sửa câu sai ẩn)** ngay trong giao diện popup của tiện ích.
* **Khóa điều chỉnh thời gian:** Khi bật chế độ này, hai thanh trượt **Chờ chọn đáp án** và **Chờ chuyển câu (Next)** sẽ tự động bị khóa (`disabled`) để người dùng chủ động thao tác hoàn toàn thủ công.
* **Chỉ xử lý câu người dùng đã chọn:** Extension **không tự quét hàng loạt**, **không tự chọn các câu chưa làm** và **không tự bấm Next**. Chỉ khi bạn đưa chuột click chọn một đáp án bất kỳ (kể cả đáp án sai), tiện ích mới âm thầm gọi API AI để kiểm tra:
  * Nếu chọn **đúng**: giữ nguyên.
  * Nếu chọn **sai**: tự động click đổi sang đáp án đúng với tốc độ phản hồi nhanh.
* **Hoạt động hoàn toàn ẩn:** Không hiển thị popup, thông báo hay overlay đè lên giao diện web, đồng thời hỗ trợ cả câu hỏi chọn 1 đáp án (`radio`) và nhiều đáp án (`checkbox`).

### 🌐 2. Hỗ trợ nền tảng mới: GDQP-DHDN (`v3.3.1+`)

* **Tích hợp trang web tĩnh:** Hỗ trợ chính thức `https://bun04.github.io/GDQP-DHDN/*` thông qua `content_gdqp.js`.
* **Tương thích linh hoạt:** Tự động nhận diện câu hỏi và đáp án ở cả dạng danh sách nhiều câu trên một trang lẫn dạng Single-Question SPA.

### 🎯 3. Cơ chế tự động & Double-Check (Khi tắt Chế độ tự chọn)

* **Xử lý sự kiện chính xác:** Khi nhận index đáp án từ AI, hệ thống kích hoạt đồng thời `click()`, `checked = true` và `dispatchEvent` để đảm bảo trình duyệt ghi nhận lựa chọn.
* **Tự động hoãn câu (Delay):** Tùy chỉnh thời gian chờ chọn đáp án và chờ chuyển câu qua thanh trượt.
* **Vòng lặp Double-Check an toàn:** Tái kiểm tra DOM toàn bộ câu hỏi trên trang trước khi chuyển trang. Nếu phát hiện lỗi AI hoặc câu hỏi chưa được chọn đáp án, hệ thống sẽ **hủy lệnh Next**.

---

## 💡 Tính năng nổi bật

* 🤖 **Tích hợp AI đa dạng:** Hỗ trợ kết nối API từ **Google Gemini**, **OpenAI** và **Anthropic Claude**.
* ⚡ **2 chế độ hoạt động linh hoạt:**
  * **Chế độ tự động:** Tự quét, chọn đáp án theo thời gian delay và chuyển câu.
  * **Chế độ tự chọn (Sửa câu sai ẩn):** Bạn tự click đáp án, tool âm thầm kiểm tra và chỉ sửa lại câu sai ngay lập tức.
* 🌐 **Đa nền tảng:** Hoạt động trên **LMS DUT**, **LMS DES UDN (`daotao.des.udn.vn`)**, **Azota** và **GDQP-DHDN (`bun04.github.io/GDQP-DHDN/`)**.
* 🔒 **Double-Check Protection:** Kiểm tra 2 lớp trước khi chuyển trang ở chế độ tự động.
* 📊 **Test kết nối trực tiếp:** Kiểm tra API Key và Model ngay trên giao diện popup trước khi sử dụng.

---

## 📁 Cấu trúc thư mục

```text
Solver-Core/
├── manifest.json       # Cấu hình extension v3.3.2 & quyền truy cập trang web
├── background.js       # Service worker & chặn request giám sát
├── ai_bridge.js        # Cầu nối gọi API Gemini / OpenAI / Anthropic
├── stealth.js          # Ẩn trạng thái tab, visibility & chặn sự kiện giám sát
├── inject.js           # Script khởi tạo ở MAIN world
├── content_lms.js      # Xử lý LMS DUT & LMS DES UDN (Auto + Manual Intercept)
├── content_azota.js    # Xử lý Azota (Auto + Manual Intercept)
├── content_gdqp.js     # Xử lý GDQP-DHDN (Auto + Manual Intercept)
├── popup.html          # Giao diện cài đặt extension
├── popup.js            # Logic lưu cấu hình, test API & khóa thanh trượt
├── icon.png            # Biểu tượng tiện ích
└── README.md           # Tài liệu hướng dẫn sử dụng
```

---

## 🚀 Hướng dẫn cài đặt nhanh (3 bước)

### Bước 1: Tải tiện ích về máy

1. Tải gói mã nguồn **`Solver-Core-v3.3.2`** mới nhất (hoặc giải nén từ file `.zip`).
2. Đảm bảo tất cả các file nằm chung trong một thư mục (ví dụ: `solver-core`).

### Bước 2: Cài đặt vào trình duyệt (Chrome / Microsoft Edge)

1. Mở trình duyệt và truy cập:
   * **Chrome:** `chrome://extensions/`
   * **Edge:** `edge://extensions/`
2. Bật công tắc **Chế độ nhà phát triển (Developer Mode)** ở góc trên bên phải.
3. Nhấn **Tải tiện ích đã giải nén (Load unpacked)** và chọn thư mục `solver-core`.

### Bước 3: Cấu hình và sử dụng

1. Nhấp vào biểu tượng **Solver Core** trên thanh công cụ trình duyệt.
2. Nhập **API Key**, chọn **Provider** và **Model**.
3. Tùy chọn chế độ:
   * **Bật** `Chế độ tự chọn (Sửa câu sai ẩn)` nếu bạn muốn tự click tay và để tool âm thầm sửa câu sai (các thanh trượt thời gian sẽ tự khóa).
   * **Tắt** `Chế độ tự chọn (Sửa câu sai ẩn)` nếu bạn muốn tool tự động giải và chuyển câu theo thời gian delay đã chỉnh.
4. Bấm **TEST KẾT NỐI** để kiểm tra API, sau đó nhấn **LƯU CẤU HÌNH**.

---

## ⚙️ Cách lấy Gemini API Key (Miễn phí)

1. Truy cập **[Google AI Studio](https://aistudio.google.com/)** và đăng nhập tài khoản Google.
2. Vào mục **Dashboard** ➔ chọn **API keys** ➔ nhấn **Create API Key**.

   > ⚠️ **Lưu ý:** Giữ API Key bảo mật, tuyệt đối không chia sẻ cho người khác.
3. Sao chép Key vừa tạo và dán vào ô **API Key** trong tiện ích Solver Core.
4. Model khuyến nghị: **`gemini-3.1-flash-lite`** (tốc độ phản hồi nhanh và hạn mức RPM/Token cao).

---

## ⚠️ Lưu ý & Khắc phục sự cố

* **Extension chưa nhận diện câu hỏi trên GDQP-DHDN:** Kiểm tra lại đường dẫn có đúng định dạng `https://bun04.github.io/GDQP-DHDN/...` và đã bấm **Reload** tiện ích sau khi cập nhật hay chưa.
* **Tool không sửa đáp án ở Chế độ tự chọn:**
  * Đảm bảo bạn đã gạt bật `Chế độ tự chọn (Sửa câu sai ẩn)` và bấm **LƯU CẤU HÌNH**, sau đó tải lại (F5) trang bài tập.
  * Kiểm tra API Key và tên Model bằng nút **TEST KẾT NỐI** (có thể do hết hạn mức Rate Limit hoặc mạng gián đoạn).
* **Tốc độ sửa đáp án:** Ở Chế độ tự chọn, tool không chờ `answerDelay` mà chỉ phụ thuộc vào tốc độ phản hồi thực tế của API AI.

---

## 📜 Bản quyền & Điều khoản sử dụng

* **Ý tưởng & Phát triển bởi:** **Hung Nguyen** (Vibe coding).
* **Mục đích sử dụng:** Dự án được phát triển nhằm mục đích hỗ trợ học tập, nghiên cứu công nghệ và thử nghiệm tự động hóa Web.
* **Quy định trích dẫn:** Khi tham khảo, fork hoặc phát triển lại từ dự án này, vui lòng ghi rõ nguồn tác giả (**Hung Nguyen**) và đính kèm liên kết trỏ về dự án gốc.

**Chúc các bạn học tập hiệu quả và đạt kết quả cao!** 🚀
