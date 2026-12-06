p='D:/Antigravity/sae-rit-tool-management/public/index.html'
s=open(p,encoding='utf-8').read()
smtp=s.find('SMTP Setup Guide')
print('smtp at', smtp)
# find next panel or closing
i=s.find('</div></div></section>', smtp)
print('section end at', i)
print(repr(s[smtp:smtp+60]))
print(repr(s[i-20:i+20]))