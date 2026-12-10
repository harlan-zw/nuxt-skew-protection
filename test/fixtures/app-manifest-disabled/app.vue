<script setup lang="ts">
// `#imports` resolves through the imports that the module registers.
import { useSkewProtection } from '#imports'

const { clientVersion } = useSkewProtection()
</script>

<template>
  <div>
    <p id="client-version">
      {{ clientVersion }}
    </p>
    <SkewNotification force-open>
      <p>Update available</p>
    </SkewNotification>
  </div>
</template>
