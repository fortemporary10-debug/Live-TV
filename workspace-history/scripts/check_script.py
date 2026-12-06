p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
print('has openReview:', 'function openReview' in s)
print('has adminTab:', 'function adminTab' in s)
print('script len:', s[s.rfind('<script>'):].__len__())
