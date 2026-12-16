<script setup lang="ts">
import LegalPage from '@/components/LegalPage.vue'
import { BRAND_NAME, CONTACT_EMAIL } from '@/config/brand'
</script>

<template>
  <LegalPage title="Chính sách quyền riêng tư" updated="2026-12-16">
    <p>
      {{ BRAND_NAME }} là dự án cá nhân. Trang này nói ngắn gọn chúng tôi lưu những dữ liệu gì, dùng chúng để làm gì và bạn
      có thể làm gì với chúng.
    </p>

    <h2>Dữ liệu tài khoản</h2>
    <ul>
      <li>Khi đăng ký, chúng tôi lưu email và mật khẩu của bạn. Mật khẩu được lưu dưới dạng băm (hash), không ai đọc lại được.</li>
      <li>
        Nếu bạn tiếp tục với Google, chúng tôi nhận và lưu email, tên và mã định danh tài khoản Google của bạn. Chúng tôi
        không nhận mật khẩu Google.
      </li>
      <li>Email chỉ dùng để xác thực tài khoản và đặt lại mật khẩu. Chúng tôi không gửi quảng cáo.</li>
      <li>Để giữ bạn đăng nhập, trình duyệt lưu một cookie phiên. Chúng tôi không dùng cookie quảng cáo hay theo dõi.</li>
    </ul>

    <h2>Dữ liệu click</h2>
    <p>Mỗi khi ai đó mở một link ngắn, chúng tôi lưu:</p>
    <ul>
      <li>Địa chỉ IP đầy đủ</li>
      <li>Trang mà người đó bấm vào link (referrer)</li>
      <li>Thông tin trình duyệt và thiết bị (user agent)</li>
      <li>Quốc gia, suy ra từ địa chỉ IP</li>
    </ul>
    <p>Dữ liệu này dùng để tạo thống kê click cho chủ link.</p>

    <h2>Lưu trữ và xóa dữ liệu</h2>
    <ul>
      <li>Dữ liệu được giữ cho tới khi link hoặc tài khoản bị xóa. Xóa một link sẽ xóa luôn dữ liệu click của link đó.</li>
      <li>
        Để xóa tài khoản và toàn bộ dữ liệu, hãy gửi email tới {{ CONTACT_EMAIL }}. Hiện chưa có chức năng tự xóa tài khoản
        trong ứng dụng.
      </li>
    </ul>

    <h2>Chia sẻ dữ liệu</h2>
    <p>Chúng tôi không bán hay cho thuê dữ liệu của bạn.</p>
    <p>
      Khi bạn tạo link, URL đích được gửi tới Google Safe Browsing để kiểm tra có phải trang lừa đảo hay phần mềm độc hại
      không.
    </p>

    <h2>Liên hệ</h2>
    <p>Mọi câu hỏi về quyền riêng tư, hãy gửi email tới {{ CONTACT_EMAIL }}.</p>
  </LegalPage>
</template>
