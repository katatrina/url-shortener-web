<script setup lang="ts">
import { LINK_QUOTA } from '@/api/links'
import LegalPage from '@/components/LegalPage.vue'
import { BRAND_NAME, CONTACT_EMAIL } from '@/config/brand'
</script>

<template>
  <LegalPage title="Điều khoản sử dụng" updated="2026-12-06">
    <p>{{ BRAND_NAME }} là dự án cá nhân. Khi dùng dịch vụ, bạn đồng ý với các điều khoản ngắn dưới đây.</p>

    <h2>Không được dùng để</h2>
    <ul>
      <li>Lừa đảo, giả mạo để lấy thông tin người khác (phishing)</li>
      <li>Phát tán phần mềm độc hại (malware)</li>
      <li>Dẫn tới nội dung vi phạm pháp luật Việt Nam</li>
    </ul>
    <p>Chúng tôi có quyền chặn hoặc xóa link vi phạm mà không cần báo trước.</p>

    <h2>Giới hạn</h2>
    <ul>
      <li>Mỗi tài khoản tạo được tối đa {{ LINK_QUOTA }} link.</li>
      <li>Tính năng và giới hạn của dịch vụ có thể thay đổi.</li>
    </ul>

    <h2>Không bảo đảm</h2>
    <p>
      Dịch vụ được cung cấp "như hiện có". Chúng tôi không cam kết dịch vụ luôn hoạt động liên tục, và link có thể tạm thời
      không mở được.
    </p>

    <h2>Liên hệ</h2>
    <p>Mọi câu hỏi về điều khoản, hãy gửi email tới {{ CONTACT_EMAIL }}.</p>
  </LegalPage>
</template>
