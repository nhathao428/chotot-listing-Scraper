// Trimmed from a real gateway.chotot.com response (Dec 2026); seller details kept
// only to prove they are stripped.
export const ad1 = {
  account_id: 454908, account_name: 'Hoàng', full_name: 'Hoàng', avatar: 'https://cdn.chotot.com/uac2/454908',
  seller_info: { full_name: 'Hoàng', live_ads: 1, sold_ads: 1 },
  ad_id: 180529532, list_id: 136191000, area_name: 'Thành phố Thủ Đức', ward_name: 'Phường Linh Trung',
  region_name: 'Tp Hồ Chí Minh', category: 1020, category_name: 'Nhà ở',
  body: 'Cần cho thuê nhà nguyên căn.\n- Giá thuê: 9.000.000 VNĐ/tháng.\n\nLiên hệ xem nhà trực tiếp: Hoàng - 0939266572',
  subject: 'Chính chủ cho thuê nhà 1 trệt 1 lầu Linh Trung Thủ Đức',
  price: 9000000, price_string: '9 triệu/tháng', size: 50, rooms: 2, toilets: 2, floors: 2,
  street_name: 'Đường số 16', latitude: 10.861125, longitude: 106.78257,
  images: ['https://cdn.chotot.com/a.jpg', 'https://cdn.chotot.com/b.jpg'], number_of_images: 9,
  list_time: 1796297574213, type: 'u', is_shop_verified: false,
};
export const ad2 = {
  account_id: 561576, full_name: 'Toàn', list_id: 135531721, area_name: 'Quận Tân Bình', region_name: 'Tp Hồ Chí Minh',
  category: 1050, category_name: 'Phòng trọ', subject: 'Cho thuê phòng khu Bàu Cát',
  body: 'Phòng 19m2. Gọi 0909.123.456 hoặc +84 912 345 678, mail toan@example.com', price: 2800000,
  price_string: '2,8 triệu/tháng', size: 19, list_time: 1796297588533, type: 's',
};

export function page(ads, total) { return { ads, total }; }
