p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
print('openReview:', 'function openReview' in s)
print('adminTab:', 'function adminTab' in s)
print('demo creds:', 'demo-credentials' in s)
"