export const LESSONS = [
  {
    id: 'ps-1-giao-dien-canvas',
    category: 'lam-quen',
    grade: 6,
    level: 'co-ban',
    folderId: '01-LAM-QUEN-PHOTOSHOP',
    title: 'Bài 1: Làm quen Không gian làm việc Photoshop, Canvas & Phím tắt',
    durationMinutes: 15,
    xpReward: 50,
    summary:
      'Nhận diện thanh Công cụ (Toolbar), Thanh Thuộc tính (Options Bar), Bảng Layer bên phải, Vùng làm việc Canvas và bộ phím tắt cơ bản.',
    objectives: [
      'Phân biệt các khu vực chính trên giao diện Photoshop Studio (Toolbar, Canvas, Layers, Adjustments).',
      'Thay đổi kích thước Canvas / Crop ảnh theo tỉ lệ chuẩn 4:3 (800×600) hoặc Banner.',
      'Sử dụng thành thạo phím tắt chọn công cụ nhanh: V (Move), C (Crop), B (Brush), T (Text), Z (Zoom).',
    ],
    shortcuts: [
      { keys: 'V', desc: 'Công cụ Di chuyển (Move Tool) — kéo thả Layer' },
      { keys: 'C', desc: 'Công cụ Cắt khung ảnh (Crop Tool)' },
      { keys: 'Ctrl + Z', desc: 'Hoàn tác thao tác vừa làm (Undo)' },
      { keys: 'Ctrl + 0', desc: 'Thu phóng ảnh vừa khít màn hình (Fit on Screen)' },
    ],
    ribbonHighlights: [
      { tab: 'Toolbar trái', item: 'Move (V) / Marquee (M) / Crop (C)', note: 'Chọn, di chuyển và cắt cúp bố cục ảnh' },
      { tab: 'Properties / Canvas', item: 'Kích thước 800×600 / 1200×450', note: 'Đặt lại khung ảnh chuẩn in ấn hoặc web' },
      { tab: 'Bảng Layers', item: 'Biểu tượng Con mắt & Khóa', note: 'Ẩn/hiện hoặc khóa lớp nền tránh xô lệch' },
    ],
    steps: [
      'Mở Photoshop Studio, quan sát vùng ảnh chính ở giữa (Canvas) và danh sách lớp ảnh ở bảng Layers bên phải.',
      'Chọn công cụ Crop (C) hoặc nhập kích thước chuẩn ở thanh thông số phía trên để cắt khung hình thừa.',
      'Dùng công cụ Move (V) để căn chỉnh vị trí lớp ảnh nằm ngay ngắn trong khung Canvas.',
    ],
    quiz: [
      {
        question: 'Trong Photoshop, phím tắt nào chọn nhanh công cụ Di chuyển (Move Tool)?',
        options: ['M', 'V', 'C', 'T'],
        correctIndex: 1,
        explanation: 'Phím V kích hoạt Move Tool dùng để kéo di chuyển đối tượng hoặc Layer trên Canvas.',
      },
      {
        question: 'Để cắt bỏ phần rìa thừa của bức ảnh cho đúng tỉ lệ 800×600, em dùng công cụ nào?',
        options: ['Brush Tool (B)', 'Crop Tool (C)', 'Text Tool (T)', 'Eyedropper (I)'],
        correctIndex: 1,
        explanation: 'Crop Tool (phím C) dùng để cắt cúp khung ảnh và loại bỏ phần ngoài khung.',
      },
    ],
    linkedExerciseId: 'ex-ps-1',
  },
  {
    id: 'ps-2-vung-chon-cat-ghep',
    category: 'lam-quen',
    grade: 6,
    level: 'co-ban',
    folderId: '02-VUNG-CHON-VA-CAT-GHEP',
    title: 'Bài 2: Vùng chọn cơ bản, Công cụ Cọ Brush & Hình khối Shape',
    durationMinutes: 20,
    xpReward: 60,
    summary:
      'Tìm hiểu cách khoanh vùng chọn chữ nhật/elip, vẽ trang trí bằng Brush (B) và chèn hình khối Shape (U) tạo huy hiệu đẹp mắt.',
    objectives: [
      'Phân biệt vùng chọn Marquee (M) và công cụ tạo hình khối Vector Shape (U).',
      'Điều chỉnh kích thước nét cọ (Brush Size) và chọn màu vẽ phù hợp.',
      'Phối hợp hình khối làm nền và tô điểm chi tiết gọn gàng.',
    ],
    shortcuts: [
      { keys: 'M', desc: 'Công cụ Tạo vùng chọn Chữ nhật / Hình tròn (Marquee)' },
      { keys: 'B', desc: 'Công cụ Cọ vẽ (Brush Tool)' },
      { keys: 'U', desc: 'Công cụ Vẽ hình khối (Rectangle / Ellipse / Star)' },
      { keys: 'Ctrl + D', desc: 'Bỏ chọn vùng đang khoanh (Deselect)' },
    ],
    ribbonHighlights: [
      { tab: 'Brush (B)', item: 'Kích thước (Size) & Màu vẽ', note: 'Vẽ tự do hoặc chấm điểm nhấn trên lớp Paint/Photo' },
      { tab: 'Shape (U)', item: 'Rect / Ellipse / Star / Pill', note: 'Tạo khung nền, nút bấm, huy hiệu sắc nét' },
      { tab: 'Marquee (M)', item: 'Khoanh vùng chọn', note: 'Giới hạn khu vực chỉnh sửa hoặc đánh dấu bố cục' },
    ],
    steps: [
      'Nhấn nút "+ Thêm Hình khối" hoặc chọn Shape (U) để vẽ khung nền chữ nhật bo góc hay hình tròn.',
      'Chọn công cụ Brush (B), chỉnh kích thước cọ (8–24px) và chấm màu vẽ lên lớp mới để trang trí.',
      'Sắp xếp các lớp sao cho chi tiết vẽ nổi bật trên nền ảnh.',
    ],
    quiz: [
      {
        question: 'Tổ hợp phím Ctrl + D trong Photoshop có tác dụng gì?',
        options: ['Nhân đôi Layer', 'Xóa Layer đang chọn', 'Bỏ vùng chọn đang nhấp nháy (Deselect)', 'Lưu tệp ảnh PNG'],
        correctIndex: 2,
        explanation: 'Ctrl + D là phím tắt Deselect giúp hủy vùng chọn khi em đã thao tác xong.',
      },
      {
        question: 'Công cụ nào cho phép vẽ các khối hình học (chữ nhật, elip, ngôi sao) sắc nét không bị vỡ hạt khi phóng to?',
        options: ['Crop Tool', 'Shape Tool (U)', 'Eraser Tool', 'Blur Tool'],
        correctIndex: 1,
        explanation: 'Shape Tool tạo đối tượng vector sắc nét ở mọi kích thước.',
      },
    ],
    linkedExerciseId: 'ex-ps-2',
  },
  {
    id: 'ps-3-quan-ly-layer',
    category: 'layer-mask',
    grade: 7,
    level: 'co-ban',
    folderId: '03-LAYER-VA-MAT-NA',
    title: 'Bài 3: Nguyên lý Layer (Lớp ảnh), Độ mờ Opacity & Thứ tự xếp chồng',
    durationMinutes: 20,
    xpReward: 70,
    summary:
      'Làm chủ khái niệm quan trọng nhất của Photoshop: Xếp chồng Layer như các tấm kính trong suốt, ẩn/hiện con mắt và chỉnh Opacity.',
    objectives: [
      'Hiểu quy tắc Layer nằm phía trên trong bảng Layers sẽ che phủ Layer nằm bên dưới.',
      'Biết tạo Layer mới, nhân đôi Layer, đổi tên rõ ràng và điều chỉnh thứ tự Lên / Xuống.',
      'Sử dụng thanh trượt Opacity (0–100%) để làm lớp nền mờ dịu cho chữ dễ đọc.',
    ],
    shortcuts: [
      { keys: 'Ctrl + J', desc: 'Nhân đôi Layer đang chọn (Duplicate Layer)' },
      { keys: 'Ctrl + [ / ]', desc: 'Di chuyển Layer xuống dưới / lên trên một bậc' },
      { keys: '0 – 9 (khi dùng Move)', desc: 'Đặt nhanh Opacity (5 = 50%, 0 = 100%)' },
    ],
    ribbonHighlights: [
      { tab: 'Bảng Layers', item: 'Nút ▲ Đưa lên / ▼ Đưa xuống', note: 'Sắp xếp lớp chữ luôn nằm trên lớp ảnh nền' },
      { tab: 'Bảng Layers', item: 'Thanh Opacity (%)', note: 'Chỉnh độ trong suốt cho khung nền hoặc hiệu ứng' },
      { tab: 'Bảng Layers', item: 'Nhân đôi / Đổi tên', note: 'Quản lý dự án nhiều lớp khoa học, tránh nhầm lẫn' },
    ],
    steps: [
      'Tạo một Shape làm dải băng nền cho tiêu đề và kéo xuống ngay dưới Layer chữ, trên Layer ảnh.',
      'Giảm Opacity của dải băng nền xuống khoảng 75–85% để vẫn thấy mờ nét phong cảnh phía sau.',
      'Kiểm tra biểu tượng Con mắt để đảm bảo mọi Layer cần thiết đều đang hiển thị.',
    ],
    quiz: [
      {
        question: 'Nếu Layer chữ "Chúc mừng 20/11" bị Layer ảnh nền che mất, em cần làm gì?',
        options: [
          'Tăng độ sáng của ảnh nền',
          'Kéo/Đưa Layer chữ lên phía trên Layer ảnh nền trong bảng Layers',
          'Xóa Layer ảnh nền đi',
          'Dùng công cụ Crop cắt ảnh',
        ],
        correctIndex: 1,
        explanation: 'Layer xếp ở vị trí cao hơn trong bảng Layers sẽ hiển thị đè lên trên các Layer phía dưới.',
      },
      {
        question: 'Thanh thông số Opacity = 50% có nghĩa là gì?',
        options: ['Layer bị xoay 50 độ', 'Layer thu nhỏ còn 50%', 'Layer trong suốt một nửa (50%)', 'Layer phóng to 150%'],
        correctIndex: 2,
        explanation: 'Opacity kiểm soát độ đục/trong suốt của Layer: 100% là đặc hoàn toàn, 0% là tàng hình.',
      },
    ],
    linkedExerciseId: 'ex-ps-3',
  },
  {
    id: 'ps-4-blending-mode',
    category: 'layer-mask',
    grade: 7,
    level: 'kha',
    folderId: '03-LAYER-VA-MAT-NA',
    title: 'Bài 4: Chế độ hòa trộn (Blending Mode): Multiply, Screen & Overlay',
    durationMinutes: 20,
    xpReward: 75,
    summary:
      'Khám phá phép màu hòa trộn ánh sáng giữa hai Layer chồng lên nhau để tạo hiệu ứng ánh nắng, làm tối nền hoặc tăng rực rỡ.',
    objectives: [
      'Phân biệt 3 chế độ hòa trộn phổ biến nhất: Multiply (làm tối/lọc trắng), Screen (làm sáng/lọc đen), Overlay (tăng tương phản).',
      'Kết hợp Blending Mode với chỉnh Brightness/Contrast để tạo bố cục ánh sáng hài hòa.',
    ],
    shortcuts: [
      { keys: 'Shift + + / -', desc: 'Chuyển nhanh qua các chế độ hòa trộn Blending Mode' },
    ],
    ribbonHighlights: [
      { tab: 'Layers → Blend Mode', item: 'Screen', note: 'Giữ lại vùng sáng/ánh nắng, loại bỏ nền tối của lớp hòa trộn' },
      { tab: 'Layers → Blend Mode', item: 'Multiply', note: 'Nhân màu giúp hòa bóng đổ hoặc lọc bỏ nền trắng' },
      { tab: 'Layers → Blend Mode', item: 'Overlay', note: 'Vừa tăng sáng vùng sáng vừa nhấn sâu vùng tối tạo chiều sâu' },
    ],
    steps: [
      'Chọn Layer hiệu ứng ánh sáng (Light Flare) nằm trên ảnh phong cảnh.',
      'Đổi chế độ hòa trộn từ Normal sang Screen để ánh nắng hòa quyện mượt mà vào bầu trời.',
      'Chỉnh thêm Contrast hoặc Overlay cho dải tiêu đề nổi bật.',
    ],
    quiz: [
      {
        question: 'Để ghép một ảnh vệt nắng/pháo hoa có nền đen vào bức ảnh ban đêm mà nền đen tự biến mất, nên chọn Blending Mode nào?',
        options: ['Normal', 'Multiply', 'Screen', 'Grayscale'],
        correctIndex: 2,
        explanation: 'Screen lọc bỏ phần màu đen tối và chỉ giữ lại các tia sáng rực rỡ hòa lên lớp dưới.',
      },
      {
        question: 'Chế độ Multiply thường dùng khi nào?',
        options: ['Lọc bỏ nền trắng, tạo bóng đổ tự nhiên', 'Chuyển ảnh sang đen trắng', 'Làm mờ hậu cảnh', 'Cắt bớt kích thước ảnh'],
        correctIndex: 0,
        explanation: 'Multiply nhân giá trị màu khiến màu trắng trở nên trong suốt, rất hữu ích cho chữ ký/bóng đổ.',
      },
    ],
    linkedExerciseId: 'ex-ps-4',
  },
  {
    id: 'ps-5-layer-mask',
    category: 'layer-mask',
    grade: 8,
    level: 'kha',
    folderId: '03-LAYER-VA-MAT-NA',
    title: 'Bài 5: Mặt nạ lớp (Layer Mask) — Che giấu không phá hủy ảnh',
    durationMinutes: 25,
    xpReward: 85,
    summary:
      'Thay vì dùng Tẩy (Eraser) xóa vĩnh viễn điểm ảnh, Layer Mask giúp ẩn/hiện từng vùng của bức ảnh linh hoạt và giữ nguyên vẹn ảnh gốc.',
    objectives: [
      'Hiểu nguyên tắc vàng của Layer Mask: Màu Trắng = Hiện, Màu Đen = Ẩn, Xám/Gradient = Chuyển mờ êm ái.',
      'Áp dụng Mặt nạ hình tròn (Focus Spotlight) hoặc Mặt nạ chuyển sắc (Gradient Fade) để ghép 2 bức ảnh tự nhiên.',
    ],
    shortcuts: [
      { keys: 'X', desc: 'Đảo nhanh màu Tiền cảnh / Hậu cảnh (Đen ↔ Trắng) khi tô Mask' },
      { keys: '\\ (Backslash)', desc: 'Bật/tắt xem vùng phủ mặt nạ' },
    ],
    ribbonHighlights: [
      { tab: 'Bảng Layers', item: 'Nút Mặt nạ (Layer Mask)', note: 'Bật mặt nạ và chọn kiểu Center Circle hoặc Gradient Fade' },
      { tab: 'Canvas', item: 'Hòa quyện 2 lớp ảnh', note: 'Lớp trên mờ dần vào lớp nền tạo hiệu ứng ghép nghệ thuật' },
    ],
    steps: [
      'Chọn Layer ảnh chủ thể đặt phía trên Layer nền phong cảnh.',
      'Bấm nút "+ Mặt nạ (Layer Mask)" trong bảng Layers và chọn kiểu mặt nạ phù hợp (Gradient Fade hoặc Center Circle).',
      'Điều chỉnh vị trí và Opacity để hai bức ảnh ăn khớp tự nhiên thành một tổng thể.',
    ],
    quiz: [
      {
        question: 'Tại sao chuyên gia Photoshop thích dùng Layer Mask thay vì công cụ Eraser (Tẩy)?',
        options: [
          'Layer Mask giữ nguyên dữ liệu ảnh gốc, có thể khôi phục vùng đã ẩn bất cứ lúc nào',
          'Eraser không chạy được trên máy Windows',
          'Layer Mask tự động dịch tiếng Anh sang tiếng Việt',
          'Layer Mask làm giảm dung lượng tệp xuống 0 byte',
        ],
        correctIndex: 0,
        explanation: 'Layer Mask là kỹ thuật chỉnh sửa không phá hủy (Non-destructive editing).',
      },
      {
        question: 'Khi tô lên Layer Mask, màu nào làm ẩn vùng ảnh đó đi?',
        options: ['Màu Trắng', 'Màu Đen', 'Màu Xanh dương', 'Màu Vàng'],
        correctIndex: 1,
        explanation: 'Trên Layer Mask: Đen = Ẩn (Conceal), Trắng = Hiện (Reveal).',
      },
    ],
    linkedExerciseId: 'ex-ps-5',
  },
  {
    id: 'ps-6-chinh-mau-filter',
    category: 'chinh-mau',
    grade: 8,
    level: 'co-ban',
    folderId: '04-CHINH-MAU-VA-ANH-SANG',
    title: 'Bài 6: Cân bằng Ánh sáng, Màu sắc (Adjustments) & Bộ lọc Filter',
    durationMinutes: 20,
    xpReward: 70,
    summary:
      'Cứu những bức ảnh chụp bị thiếu sáng, xỉn màu hoặc tạo chiều sâu xóa phông bằng Brightness/Contrast, Saturation, Blur và Sepia.',
    objectives: [
      'Chỉnh Độ sáng (Brightness), Độ tương phản (Contrast) và Độ bão hòa màu (Saturation).',
      'Ứng dụng bộ lọc Gaussian Blur để làm mờ hậu cảnh nổi bật chủ thể, hoặc Sepia / Grayscale tạo sắc thái kỷ yếu cổ điển.',
    ],
    shortcuts: [
      { keys: 'Ctrl + U', desc: 'Mở bảng Hue / Saturation chỉnh độ rực màu' },
      { keys: 'Ctrl + L', desc: 'Mở bảng Levels cân bằng vùng tối - trung gian - sáng' },
    ],
    ribbonHighlights: [
      { tab: 'Bảng Adjustments', item: 'Brightness / Contrast', note: 'Tăng sáng cho ảnh tối và tăng chiều sâu tương phản' },
      { tab: 'Bảng Adjustments', item: 'Saturation & Sepia', note: 'Tăng độ tươi tắn hoặc phủ tông màu nâu cổ điển' },
      { tab: 'Filter', item: 'Gaussian Blur', note: 'Làm mờ phông nền phía sau (Bokeh) cho ảnh chân dung' },
    ],
    steps: [
      'Chọn Layer ảnh cần chỉnh màu ở bảng Layers.',
      'Mở tab Chỉnh màu (Adjustments), kéo thanh Độ sáng (+15..+30) và Tương phản (+10..+25).',
      'Áp dụng Sepia hoặc Blur nếu muốn tạo chiều sâu cổ điển cho tấm ảnh.',
    ],
    quiz: [
      {
        question: 'Thông số Saturation dùng để điều chỉnh yếu tố nào của bức ảnh?',
        options: ['Độ phân giải Pixel', 'Độ rực rỡ / bão hòa màu sắc', 'Kích thước khung ảnh', 'Phông chữ tiêu đề'],
        correctIndex: 1,
        explanation: 'Tăng Saturation giúp màu sắc tươi rực hơn; giảm về -100 biến ảnh thành đen trắng.',
      },
      {
        question: 'Để tạo hiệu ứng xóa phông làm mờ nhẹ nền sau chủ thể, em dùng bộ lọc nào?',
        options: ['Blur (Làm mờ)', 'Crop', 'Shape', 'Move'],
        correctIndex: 0,
        explanation: 'Bộ lọc Blur làm nhòe các chi tiết hậu cảnh để thu hút ánh nhìn vào chủ thể sắc nét phía trước.',
      },
    ],
    linkedExerciseId: 'ex-ps-6',
  },
  {
    id: 'ps-7-phuc-che-retouch',
    category: 'chinh-mau',
    grade: 8,
    level: 'kha',
    folderId: '05-PHUC-CHE-VA-RETOUCH',
    title: 'Bài 7: Phục chế ảnh & Chỉnh sửa chi tiết bằng Brush / Retouch',
    durationMinutes: 20,
    xpReward: 80,
    summary:
      'Kỹ thuật chấm xóa vết xước/chi tiết thừa trên ảnh cũ và dặm sáng bằng cọ Retouch kết hợp bảng Adjustments.',
    objectives: [
      'Sử dụng công cụ Brush / Spot Retouch chấm sửa vùng ảnh cần phục hồi.',
      'Phối hợp phục chế chi tiết với cân bằng ánh sáng, độ tương phản để ảnh phục chế trông tự nhiên.',
    ],
    shortcuts: [
      { keys: 'J', desc: 'Spot Healing Brush (Chấm xóa chi tiết thừa tự động)' },
      { keys: 'S', desc: 'Clone Stamp (Nhân bản vùng ảnh mẫu)' },
      { keys: '[ / ]', desc: 'Thu nhỏ / Phóng to nhanh đầu cọ Brush' },
    ],
    ribbonHighlights: [
      { tab: 'Toolbar', item: 'Brush / Retouch (B)', note: 'Chấm khử vết xước và vẽ bổ sung chi tiết lên ảnh' },
      { tab: 'Adjustments', item: 'Sepia & Contrast', note: 'Phủ tông kỷ niệm hoặc làm rõ nét ảnh cũ bị ố mờ' },
    ],
    steps: [
      'Chọn Layer ảnh kỷ yếu, kiểm tra các vùng bị mờ tối hoặc cần chấm chỉnh.',
      'Dùng công cụ Brush/Retouch chấm tối thiểu 3–5 nét sửa lên vùng ảnh.',
      'Tinh chỉnh Độ tương phản (+15) và thêm chữ chú thích năm học.',
    ],
    quiz: [
      {
        question: 'Trong Photoshop, phím tắt J dùng để chọn công cụ nào hỗ trợ xóa mụn/vết xước nhanh?',
        options: ['Type Tool', 'Spot Healing Brush', 'Crop Tool', 'Zoom Tool'],
        correctIndex: 1,
        explanation: 'Spot Healing Brush (J) tự động lấy mẫu vùng xung quanh để che phủ vết xước rất nhanh.',
      },
      {
        question: 'Hai phím ngoặc vuông [ và ] có tác dụng gì khi đang cầm công cụ Brush?',
        options: ['Đóng tệp ảnh', 'Thu nhỏ hoặc phóng to kích thước đầu cọ', 'Xoay ảnh 90 độ', 'Xuất file PNG'],
        correctIndex: 1,
        explanation: 'Phím [ làm nhỏ đầu cọ và ] làm to đầu cọ ngay lập tức.',
      },
    ],
    linkedExerciseId: 'ex-ps-6',
  },
  {
    id: 'ps-8-typography-banner',
    category: 'poster-typo',
    grade: 8,
    level: 'nang-cao',
    folderId: '06-CHU-TYPOGRAPHY-VA-HINH-KHOI',
    title: 'Bài 8: Nghệ thuật Chữ Typography & Thiết kế Banner Web Chuẩn Kích thước',
    durationMinutes: 25,
    xpReward: 95,
    summary:
      'Thiết kế Banner ngang (1200×450) kết hợp phân cấp chữ Tiêu đề – Phụ đề rõ ràng, chọn màu tương phản và khung hình khối hiện đại.',
    objectives: [
      'Thiết lập đúng kích thước Banner chuẩn (1200×450 px) không bị cắt mất nội dung.',
      'Tạo phân cấp thị giác (Visual Hierarchy): Tiêu đề lớn in đậm + phụ đề nhỏ gọn + nút kêu gọi hành động (Shape CTA).',
      'Đảm bảo mọi chữ và hình nằm gọn trong khung an toàn (Safe Margin).',
    ],
    shortcuts: [
      { keys: 'T', desc: 'Công cụ Chữ (Horizontal Type Tool)' },
      { keys: 'Ctrl + Enter', desc: 'Kết thúc nhập nội dung chữ' },
      { keys: 'U', desc: 'Vẽ hình khối chữ nhật bo góc làm thẻ/nút bấm' },
    ],
    ribbonHighlights: [
      { tab: 'Type Tool (T)', item: 'Font + Size + Bold + Align', note: 'Phối hợp Fredoka/Be Vietnam Pro tạo tiêu đề ấn tượng' },
      { tab: 'Shape (U)', item: 'Bo góc (Corner Radius)', note: 'Làm dải băng hoặc nút CTA đẹp mắt dưới chữ' },
    ],
    steps: [
      'Đổi kích thước Canvas thành 1200×450 px theo đúng chuẩn Banner website.',
      'Thêm nền Gradient hoặc hình ảnh STEM, phủ lớp tối nhẹ (Multiply) để chữ trắng nổi bật.',
      'Chèn Tiêu đề chính (>= 42px), Phụ đề và nút Hình khối CTA nằm cân đối.',
    ],
    quiz: [
      {
        question: 'Nguyên tắc quan trọng giúp chữ tiêu đề dễ đọc khi đặt trên nền ảnh nhiều chi tiết là gì?',
        options: [
          'Dùng cỡ chữ thật nhỏ và màu trùng màu nền',
          'Tạo độ tương phản cao hoặc lót phía dưới một dải Shape mờ (Opacity/Multiply)',
          'Đặt chữ tràn ra ngoài mép Canvas',
          'Giảm Opacity của chữ xuống 10%',
        ],
        correctIndex: 1,
        explanation: 'Độ tương phản tốt và lớp nền lót (overlay/shape) giúp mắt người đọc nhận diện chữ tức thì.',
      },
      {
        question: 'Tỉ lệ Banner ngang phổ biến dùng để gắn đầu trang web CLB là kích thước nào?',
        options: ['100×100 px', '1200×450 px', '200×1000 px', '50×50 px'],
        correctIndex: 1,
        explanation: 'Khổ rộng 1200×450 px tạo không gian ngang thoáng đẹp cho Banner tiêu đề.',
      },
    ],
    linkedExerciseId: 'ex-ps-7',
  },
  {
    id: 'ps-9-thiet-ke-poster',
    category: 'poster-typo',
    grade: 9,
    level: 'nang-cao',
    folderId: '07-DU-AN-THIET-KE-THUC-TE',
    title: 'Bài 9: Quy trình Thiết kế Poster Tuyên truyền Đa Layer (Chuẩn thi ACP)',
    durationMinutes: 25,
    xpReward: 100,
    summary:
      'Kết hợp hoàn chỉnh 5+ Layer (Ảnh nền, Hiệu ứng Blend, Mặt nạ Mask, Hình khối Shape, Typography 2 tầng) tạo Poster An toàn Internet.',
    objectives: [
      'Xây dựng Poster theo đúng bố cục 3 phần: Tiêu đề thu hút — Hình ảnh trung tâm — Thông điệp kêu gọi.',
      'Phối hợp đồng thời Layer Mask, Blending Mode và Typography nhiều tầng.',
    ],
    shortcuts: [
      { keys: 'Ctrl + Shift + N', desc: 'Tạo Layer mới nhanh' },
      { keys: 'Ctrl + T', desc: 'Biến đổi kích thước / xoay đối tượng (Free Transform)' },
    ],
    ribbonHighlights: [
      { tab: 'Cấu trúc Đa Layer', item: '5+ Layer có thứ tự chuẩn', note: 'Nền → Hiệu ứng Blend → Hình minh họa Mask → Khung Shape → Chữ' },
      { tab: 'Xuất file', item: 'PNG / JPG / Dự án .json', note: 'Xuất ảnh chất lượng cao để in ấn hoặc chia sẻ trực tuyến' },
    ],
    steps: [
      'Chuẩn bị khung Poster đứng 600×800 px hoặc 800×600 px với ảnh chủ đề Công nghệ / An toàn mạng.',
      'Thêm hình khối khung thông điệp và áp dụng Layer Mask cho ảnh phụ.',
      'Chèn chữ tiêu đề "AN TOÀN INTERNET" cùng 3 nguyên tắc vàng rõ nét, cân đối.',
    ],
    quiz: [
      {
        question: 'Trong thiết kế Poster chuẩn, thành phần nào cần có kích thước lớn và tương phản mạnh nhất?',
        options: ['Chú thích bản quyền góc dưới', 'Tiêu đề chính (Headline) của Poster', 'Đường viền mảnh', 'Tên Layer'],
        correctIndex: 1,
        explanation: 'Headline (tiêu đề chính) đóng vai trò thu hút sự chú ý ngay từ 3 giây đầu tiên.',
      },
      {
        question: 'Khi xuất ảnh Poster có nhiều chữ sắc nét hoặc cần nền trong suốt để chèn lên slide, nên ưu tiên định dạng nào?',
        options: ['.txt', '.png', '.mp3', '.xlsx'],
        correctIndex: 1,
        explanation: 'PNG nén không mất dữ liệu (lossless) giúp giữ chữ siêu nét và hỗ trợ kênh trong suốt Alpha.',
      },
    ],
    linkedExerciseId: 'ex-ps-8',
  },
  {
    id: 'ps-10-tach-nen-xoa-phong',
    category: 'chinh-mau',
    grade: 9,
    level: 'nang-cao',
    folderId: '04-CHINH-MAU-VA-ANH-SANG',
    title: 'Bài 10: Chân dung Chuyên nghiệp — Tách nền Mask & Làm mờ Hậu cảnh',
    durationMinutes: 25,
    xpReward: 105,
    summary:
      'Kỹ thuật ghép chân dung nổi khối 3D bằng cách nhân đôi Layer: lớp nền làm mờ Gaussian Blur + lớp chủ thể tách bằng Layer Mask sắc nét.',
    objectives: [
      'Áp dụng kỹ thuật 2 lớp (Background Blur + Subject Mask) tạo chiều sâu trường ảnh.',
      'Cân chỉnh ánh sáng chủ thể tươi tắn mà không làm cháy sáng nền.',
    ],
    shortcuts: [
      { keys: 'Ctrl + J', desc: 'Nhân đôi lớp chân dung để tách riêng chủ thể và phông nền' },
    ],
    ribbonHighlights: [
      { tab: 'Layer Dưới (Nền)', item: 'Adjustments → Blur >= 6px', note: 'Tạo hậu cảnh Bokeh xóa phông mịn màng' },
      { tab: 'Layer Trên (Chủ thể)', item: 'Mask: Center Circle + Brightness', note: 'Giữ gương mặt sáng rõ sắc nét phía trước' },
    ],
    steps: [
      'Đảm bảo có lớp phông nền ở dưới được bật Blur (>= 6).',
      'Đặt lớp Chân dung ở trên, bật Layer Mask kiểu Center Circle để tách nổi chủ thể giữa khung.',
      'Tăng sáng nhẹ (+15) và thêm bảng tên kỷ yếu gọn đẹp ở cạnh dưới.',
    ],
    quiz: [
      {
        question: 'Cách tách lớp để tạo hiệu ứng xóa phông hậu cảnh chuẩn xác nhất là gì?',
        options: [
          'Làm mờ toàn bộ 100% ảnh gốc duy nhất',
          'Nhân đôi Layer: làm mờ lớp nền phía dưới và dùng Mask giữ sắc nét chủ thể ở lớp trên',
          'Cắt nhỏ ảnh thành 100×100 px',
          'Chuyển cả ảnh sang chế độ Multiply',
        ],
        correctIndex: 1,
        explanation: 'Giữ chủ thể sắc nét trên nền mờ giúp ảnh có chiều sâu nổi khối như chụp bằng ống kính chuyên nghiệp.',
      },
    ],
    linkedExerciseId: 'ex-ps-9',
  },
  {
    id: 'ps-11-xuat-file-he-mau',
    category: 'lam-quen',
    grade: 9,
    level: 'kha',
    folderId: '08-TAI-LIEU-PDF-VA-ANH-MAU',
    title: 'Bài 11: Hệ màu RGB / CMYK & Chuẩn xuất tệp In ấn / Web (ACP Prep)',
    durationMinutes: 15,
    xpReward: 75,
    summary:
      'Phân biệt hệ màu RGB (hiển thị màn hình) với CMYK (in ấn), độ phân giải DPI và lựa chọn định dạng PSD, PNG, JPG phù hợp.',
    objectives: [
      'Hiểu khi nào dùng RGB (Web, Slide, Mạng xã hội) và khi nào dùng CMYK (In báo tường, Banner giấy).',
      'Phân biệt định dạng PSD/JSON (lưu giữ toàn bộ Layer để sửa tiếp) với PNG/JPG (ảnh thành phẩm đã gộp lớp).',
    ],
    shortcuts: [
      { keys: 'Ctrl + S', desc: 'Lưu tệp dự án giữ nguyên Layer' },
      { keys: 'Ctrl + Shift + Alt + S', desc: 'Xuất nhanh ảnh tối ưu cho Web (Export PNG/JPG)' },
    ],
    ribbonHighlights: [
      { tab: 'Xuất tệp Studio', item: 'Xuất PNG / JPG / Lưu Dự án .json', note: 'Nắm rõ mục đích từng nút xuất tệp trong thực tế' },
    ],
    steps: [
      'Khi đang thiết kế dang dở, luôn lưu tệp dự án (.psd / .pedu.json) để giữ nguyên các Layer.',
      'Khi hoàn thiện sản phẩm nộp bài hoặc đăng web, xuất ra PNG (nét cao) hoặc JPG (nhẹ dung lượng).',
    ],
    quiz: [
      {
        question: 'Định dạng nào giữ nguyên toàn bộ các Layer, Mask và chữ để em mở ra sửa tiếp vào ngày mai?',
        options: ['JPG', 'PNG', 'Tệp dự án gốc (PSD / .pedu.json)', 'GIF'],
        correctIndex: 2,
        explanation: 'JPG và PNG gộp tất cả các lớp thành 1 ảnh phẳng; chỉ file dự án gốc mới bảo toàn cấu trúc Layer.',
      },
      {
        question: 'Khi thiết kế ấn phẩm gửi nhà in màu (tờ rơi, áp phích giấy), hệ màu chuẩn nên dùng là gì?',
        options: ['RGB', 'CMYK', 'Grayscale', 'Hex'],
        correctIndex: 1,
        explanation: 'CMYK (Cyan, Magenta, Yellow, Key/Black) là hệ màu trừ chuẩn cho mực in.',
      },
    ],
    linkedExerciseId: 'ex-ps-10',
  },
  {
    id: 'ps-12-du-an-tong-hop-acp',
    category: 'poster-typo',
    grade: 9,
    level: 'nang-cao',
    folderId: '07-DU-AN-THIET-KE-THUC-TE',
    title: 'Bài 12: Dự án Tổng hợp Bìa Tập san & Ôn thi Chứng chỉ ACP Photoshop',
    durationMinutes: 30,
    xpReward: 120,
    summary:
      'Tổng kết toàn bộ kiến thức Layer, Mask, Blending Mode, Adjustments, Brush và Typography qua bài tập thiết kế Bìa Tập san hoàn chỉnh.',
    objectives: [
      'Thành thạo quy trình từ thiết lập Canvas 1000×700 đến hoàn thiện ấn phẩm đa lớp.',
      'Tự tin hoàn thành bài thi thực hành chứng chỉ quốc tế Adobe Certified Professional (ACP) và Tin học trẻ.',
    ],
    shortcuts: [
      { keys: 'V / M / C / B / T / U', desc: 'Chuyển đổi linh hoạt 6 công cụ cốt lõi trong khi thi bấm giờ' },
    ],
    ribbonHighlights: [
      { tab: 'Kiểm tra 2 lớp', item: 'Cấu trúc kỹ thuật (3đ) + Thị giác/Bố cục (7đ)', note: 'Đạt tối thiểu 7.5/10 để nhận chứng nhận hoàn thành' },
    ],
    steps: [
      'Thiết lập Canvas 1000×700 cho Bìa Tập san Trường học.',
      'Kết hợp ảnh nền đã chỉnh sáng, hiệu ứng Blend Mode ánh sáng, ảnh lồng Layer Mask và hệ thống Shape + Typography tiêu đề chính.',
      'Chạy thử Auto-Grader kiểm tra từng tiêu chí đạt 10/10 trước khi nộp bài.',
    ],
    quiz: [
      {
        question: 'Trước khi xuất bản một ấn phẩm Bìa Tập san hoàn chỉnh, bước kiểm tra nào quan trọng nhất?',
        options: [
          'Gộp xóa hết chữ tiêu đề',
          'Kiểm tra lại thứ tự Layer, căn lề không tràn khung Canvas và độ tương phản chữ',
          'Giảm Opacity mọi lớp xuống 10%',
          'Đổi kích thước ảnh về 10×10 px',
        ],
        correctIndex: 1,
        explanation: 'Kiểm tra thứ tự Layer, Safe Margin và tương phản chữ đảm bảo sản phẩm in ra sắc nét, cân đối.',
      },
    ],
    linkedExerciseId: 'ex-ps-10',
  },
];
