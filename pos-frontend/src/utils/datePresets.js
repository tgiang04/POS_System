import dayjs from 'dayjs';

// Preset khoảng ngày cho <RangePicker presets={RANGE_PRESETS}> — giúp xem nhanh
// doanh thu "hôm qua", "tháng trước"... Dữ liệu đơn hàng được lưu vĩnh viễn nên
// chọn bao xa về trước cũng có.
export const RANGE_PRESETS = [
    { label: 'Hôm nay', value: [dayjs().startOf('day'), dayjs().endOf('day')] },
    { label: 'Hôm qua', value: [dayjs().subtract(1, 'day').startOf('day'), dayjs().subtract(1, 'day').endOf('day')] },
    { label: '7 ngày qua', value: [dayjs().subtract(6, 'day'), dayjs()] },
    { label: '30 ngày qua', value: [dayjs().subtract(29, 'day'), dayjs()] },
    { label: 'Tháng này', value: [dayjs().startOf('month'), dayjs().endOf('month')] },
    { label: 'Tháng trước', value: [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')] },
    { label: 'Năm nay', value: [dayjs().startOf('year'), dayjs().endOf('year')] },
];
