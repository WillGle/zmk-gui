# Goal Mode

Chế độ làm việc theo mục tiêu cho agent: người dùng khai báo **đích đến +
luật chơi**, agent tự chạy vòng lặp `PLAN → EXECUTE → VERIFY → REPORT` đến
khi có bằng chứng đạt mục tiêu, hoặc dừng đúng luật ở mục 5.

File này là **template + bộ luật dùng chung**. Mỗi goal cụ thể có một file
trạng thái riêng ở `.goal/<slug>/state.md` (thư mục `.goal/` đã được
gitignore). Sự thật của goal nằm trong file trạng thái + `git status`/log,
không nằm trong trí nhớ hội thoại.

## 1. Goal Contract (bắt buộc, viết trước khi code)

Copy mẫu sau vào `.goal/<slug>/state.md` và điền đầy đủ. Tiêu chí nào không
kiểm chứng được thì viết lại cho đến khi kiểm chứng được.

```md
# Goal: <tên goal>
Objective: <1 câu, động từ + kết quả đo được>
Criteria:
- [ ] <tiêu chí 1> — verify: <lệnh/output cụ thể>
- [ ] <tiêu chí 2> — verify: <lệnh/output cụ thể>
Constraints:
- <luật cứng: branch, commit style, cấm thêm dependency, ...>
Out of scope:
- <thứ tuyệt đối không làm>
Budget: <số bước/thời gian tối đa>
Checkpoints cần hỏi người: <force-push, đổi kiến trúc, xoá dữ liệu, ...>
Evidence:
- <ghi bằng chứng khi verify xong từng tiêu chí>
Next: <bước tiếp theo>
```

## 2. Workflow

```
INIT ──► PLAN ──► EXECUTE ──► VERIFY ──► REPORT ──► DONE
            ▲         │           │
            └─────────┴── fail ───┘   (sửa trong vòng, tối đa 3 lần/cùng lỗi)
                         │
                         └──► BLOCKED ──► hỏi người kèm phương án cụ thể
```

- **INIT**: parse goal từ contract. Tiêu chí mơ hồ thì hỏi ngay (kèm
  phương án lựa chọn), không đoán.
- **PLAN**: chia thành các bước atomic; mỗi bước ghi rõ cách verify.
- **EXECUTE**: làm đúng bước hiện tại; xong bước nào commit/checkpoint
  bước đó.
- **VERIFY**: chạy bằng chứng thật (build/lint/test/output) và đối chiếu
  từng criterion. Chưa verify thì không được chuyển trạng thái, không
  được báo "done".
- **REPORT**: sau mỗi vòng, ngắn gọn: đã xong gì, bằng chứng gì, việc tiếp
  theo là gì.
- **BLOCKED**: chỉ khi cần quyết định của người, hoặc cùng một lỗi lặp lại
  ≥ 3 lần. Báo cáo chặn phải gồm: nguyên nhân đã điều tra, các giả thuyết
  đã loại trừ, và phương án lựa chọn — không dừng trống.

## 3. Trạng thái bền vững

- Mở đầu mỗi session/resume: đọc `.goal/<slug>/state.md`, kiểm
  `git status` + `git log`, chạy tiếp từ checkpoint.
- Không làm lại việc đã có bằng chứng hoàn thành.
- Quyết định dài hạn ghi vào state file (hoặc tài liệu dự án liên quan),
  không chỉ nằm trong chat.
- Sau compaction, khôi phục ngữ cảnh từ state file + file liên quan +
  kết quả test gần nhất; không tự diễn giải lại requirement cũ.

## 4. Quản lý ngữ cảnh

- Mỗi bước chỉ nạp nội dung liên quan trực tiếp; không dump cả repo/log dài.
- Log dài chỉ trích dòng kết luận (pass/fail + dòng lỗi chính).
- Ưu tiên truy xuất có mục tiêu (grep đúng symbol/file) thay vì đọc lại
  toàn bộ lịch sử.

## 5. Ranh giới tự chủ

| Agent tự quyết | Bắt buộc dừng hỏi người |
|---|---|
| Chia bước, đặt tên, refactor trong phạm vi goal | Force-push / rewrite history |
| Sửa lỗi trong cùng phạm vi, lặp tối đa 3 lần | Đổi kiến trúc, thêm dependency |
| Chọn thứ tự thực hiện các bước atomic | Xoá file/dữ liệu ngoài phạm vi |
| | Hành động mâu thuẫn với Constraints đã khai |

## 6. Cấm (anti-patterns)

- Báo "done" khi mới code xong mà chưa chạy verify.
- Tự nới lỏng acceptance criteria để dễ đạt.
- Tự mở rộng scope vì "tiện tay làm luôn".
- Thử mù khi lỗi lặp lại thay vì dừng, trình bày giả thuyết đã kiểm tra.
- Báo cáo lan man; báo cáo phải map **criterion → bằng chứng**.
- Im lặng bỏ qua yêu cầu/constraint cũ sau compaction.

## 7. Mặc định của dự án này

Áp dụng cho mọi goal trong repo này trừ khi goal khai báo khác:

- Chỉ làm trên branch `main`; không tạo branch/worktree riêng.
- QMK/VIA/Vial đã được park (tháo khỏi app ở commit `5086cf3`, code còn
  trong git history): không phát triển tiếp nếu goal không yêu cầu tường minh.
- Commit atomic theo từng mối quan tâm, message dạng
  `feat(scope): ...` / `fix(scope): ...`.
- Không thêm dependency mới, không thêm test duy trì dài hạn nếu goal
  không yêu cầu; kiểm chứng bằng lint/build + script tạm khi cần.
- "Xong" nghĩa là: `npm run lint` + `npm run build` đạt, `git diff --check`
  sạch, và nếu goal đụng tới bản deploy thì bundle live trên Vercel đã
  chứa thay đổi.
- Không khôi phục `docs/`, `.storybook/`, stories hay workflow Storybook
  đã bị loại bỏ khỏi repo.
- UI: giữ các bất biến đã chốt trước đây (keycap đọc được, keyboard scale
  ổn định, editor tới được trên màn hình ngắn/hẹp, status/lỗi không làm
  thay đổi kích thước keyboard/editor) — goal mới không được phá vỡ
  âm thầm.

## 8. Mẫu báo cáo cuối goal

```md
Goal: <tên>
- Criterion 1 ✓ — bằng chứng: <output>
- Criterion 2 ✓ — bằng chứng: <output>
Commits: <hash + message, theo thứ tự>
Còn lại/rủi ro: <nếu có>
```
