# 화면에 쓰는 글자만 남긴 글꼴을 만든다. 글을 고치면 다시 돌린다.
#   python3 tools/make-fonts.py <이 폴더> <글꼴 폴더>   (글꼴 폴더: k-nanum-square-round 와 @fontsource/jua 를 푼 곳)
import sys,subprocess,glob,re,tempfile
TMP=tempfile.mkdtemp()
W,K=sys.argv[1:]
txt=''.join(open(f).read() for f in glob.glob(W+'/**/index.html',recursive=True)+glob.glob(W+'/404.html')+glob.glob(W+'/assets/*.js') if '/refs/' not in f)
han=''.join(sorted(set(re.findall('[가-힣ㄱ-ㅎㅏ-ㅣ]',txt))))
names='가각간갈감강개건견경계고곡공곽관광교구국권규균극근금기길김나남낭노누능다단담대덕도동두라란람랑래려련령로록루류륜률리린림마만말매맹명모목묘무문미민박반방배백범변별병보복봉부분비빈빛사산삼상새샘서석선설섭성세소손솔송수숙순슬승시신실심아안애양언엄여연열염엽영예오옥온완왕용우욱운웅원월위유육윤율은을음응의이익인일임자장재전정제조종좌주준중지진차찬창채천철청초최춘충치탁태택판팔평표품풍필하학한함해향허헌혁현형혜호홍화환황회효후훈휘희흥힘별봄여름달님씨팀장부과대리반번'
asc=''.join(map(chr,range(32,127)))+'·–—「」…'
U=''.join(sorted(set(han+names+asc)))
O=W+'/assets/fonts/'
for w,f in ((400,'R'),(700,'B')):
    subprocess.run(['pyftsubset',f'{K}/k-nanum-square-round/package/src/NanumSquareRound{f}.ttf','--text='+U,'--flavor=woff2','--layout-features=*',f'--output-file={O}nsr-{w}.woff2'],check=True)
# Jua: 쪽으로 나뉜 파일에서 이름 다섯 자와 숫자만 모은다
from fontTools.ttLib import TTFont
from fontTools import merge
need='사람정류장 기0123456789'
got={};parts=[]
for f in sorted(glob.glob(K+'/jua/package/files/*.woff2')):
    c=TTFont(f).getBestCmap();h=[x for x in need if ord(x) in c and x not in got]
    if h:
        for x in h: got[x]=f
        t=f'{TMP}/j{len(parts)}.ttf'
        subprocess.run(['pyftsubset',f,'--text='+''.join(h),f'--output-file={t}','--layout-features=','--drop-tables+=GSUB,GPOS,GDEF'],check=True);parts.append(t)
print(len(parts),'jua parts; missing',[x for x in need if x not in got])
m=merge.Merger().merge(parts);m.flavor='woff2';m.save(O+'jua.woff2')
