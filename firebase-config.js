// J-HUSH V3.1 • Cấu hình web cho cả hai dự án Firebase.
// Giữ cùng phiên bản với script.js. Không ghi mật khẩu vào tệp này.
// Đăng nhập V3.1 là bước kiểm tra trên thiết bị. Quyền đọc dữ liệu
// riêng của REG/FF do Firebase Authentication và Firestore Rules giới hạn.
const firebaseConfig = {
  "apiKey": "AIzaSyDYvwIPea1bMCqpaBa20sol6RB8nQga_sg",
  "authDomain": "trang-bio-cua-toi.firebaseapp.com",
  "projectId": "trang-bio-cua-toi",
  "storageBucket": "trang-bio-cua-toi.firebasestorage.app",
  "messagingSenderId": "477154277734",
  "appId": "1:477154277734:web:eae9b301bc03ce6f7db0a7",
  "measurementId": "G-F574XL6CR7"
};

const ADMIN_NAME = "Huyduc";

const JH_LEGACY_VERIFIER = {"salt": "9wJ+IGBzKhDcCLjnkgq53g==", "iterations": 600000, "hash": "w1VejtCXQ+U6YvQZlIy7sEY1RTFbXo542Fuao49Hzno="};

const firebaseConfig2 = {
  "apiKey": "AIzaSyAFj-VnvD136Slx051gHCzS7_k4H12W4ng",
  "authDomain": "he-thong-quan-li-tk.firebaseapp.com",
  "projectId": "he-thong-quan-li-tk",
  "storageBucket": "he-thong-quan-li-tk.firebasestorage.app",
  "messagingSenderId": "752124033736",
  "appId": "1:752124033736:web:6c423b0433edaca56d43fd",
  "measurementId": "G-1X6RP1611J"
};

const ACC_WRITE_TO = 'auto';

const ACC_MAX_BYTES = 800 * 1024 * 1024;

const REMIND_EMAIL = 'huyvu201226@gmail.com';

const EMAILJS = { serviceId:'', templateId:'', publicKey:'' };
