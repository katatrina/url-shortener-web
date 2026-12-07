<script setup lang="ts">
import LegalPage from '@/components/LegalPage.vue'
import { CONTACT_EMAIL } from '@/config/brand'
</script>

<template>
  <LegalPage title="Liên hệ">
    <p>Nếu link của bạn bị chặn và bạn cho rằng đây là nhầm lẫn, hãy gửi email tới {{ CONTACT_EMAIL }} kèm short link cần mở khóa.</p>
    <p>Mọi câu hỏi khác cũng gửi về địa chỉ này.</p>
  </LegalPage>
</template>
