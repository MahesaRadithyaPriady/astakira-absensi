<!DOCTYPE html>
<html>
<head>
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0f172a">
  <meta name="description" content="ASTAKIRA MEDIA">
  <meta property="og:title" content="ASTAKIRA MEDIA">
  <meta property="og:description" content="ASTAKIRA MEDIA">
  <meta property="og:image" content="/img/logo/logo-brand.png">
  <meta property="og:type" content="website">
  <link rel="icon" href="/img/logo/logo-brand.png" />
  @viteReactRefresh
  @vite('resources/js/app.jsx')
  <title>ASTAKIRA MEDIA</title>
</head>
<body>
  <div id="app"></div>
</body>
</html>
