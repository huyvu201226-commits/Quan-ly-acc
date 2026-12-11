J-HUSH Universal Push V2 - CAU HINH BAT BUOC
1. Cai Node.js LTS. Mo CMD trong push-worker: npm install; npx wrangler login
2. npx wrangler d1 create jhush-push. Dien database_id va SITE_URL dung vao wrangler.toml.
3. npx wrangler d1 execute jhush-push --remote --file=schema.sql
4. npm run keys. Luu public/private key bang npx wrangler secret put VAPID_PUBLIC va VAPID_PRIVATE. Them VAPID_EMAIL (email cua ban), ENROLL_TOKEN (ma ngau nhien dai rieng, khong dung mat khau web).
5. Tao Google service account co Cloud Datastore Viewer tren CA HAI project. Tai JSON key, chay npx wrangler secret put GOOGLE_SERVICE_ACCOUNT va dan JSON. Khong dua JSON/key/token len GitHub. Kiem tra Firestore Rules va thay dang nhap mat khau plaintext cu bang Firebase Auth truoc khi mo rong cho nhieu nguoi.
6. npm run deploy. Dien URL Worker vao push.js. Upload cac tep web len GitHub, KHONG upload push-worker hay secrets. Cai PWA, dang nhap admin, bam Thong bao day, chon 1 va nhap ENROLL_TOKEN; chon 2 de thu, 3 de tat. Moi thiet bi dang ky rieng.
7. Dong app, tao lich tra gop den han tu thiet bi khac, kiem tra sau 1-2 phut. iOS 16.4+ can cai man hinh chinh. May tat nguon khong nhan. Chrome/Edge co the can chay nen.
Cron doc hai Firestore moi phut, chi gui so luong, khong gui ten khach. Can theo doi quota Firestore/D1; lan dau co the nhac cac muc qua han cu. Chong trung theo thiet bi/moc han, khong dam bao exactly-once khi loi mang. Dang xuat huy subscription cuc bo; Worker don endpoint het han khi gui. Chua kiem thu deploy/GUI/push thuc te. Worker phu thuoc web-push va Cloudflare nodejs_compat, can xac minh khi deploy.
