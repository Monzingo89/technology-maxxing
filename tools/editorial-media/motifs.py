import math
def metaphor(d,slug,t,seq,card,bg,stroke,hi,low,box,line,dot,text,labels):
    box(52,761,616,202,card,stroke,20)
    drift=math.sin(t*2.5)
    edge=(477,901)
    if slug=='rag':
        for i in range(7):
            x=112+i*68; h=101+(i%3)*10
            y=913-h-(9*drift if i==2+seq else 0)
            box(x,y,56,h,['#865a42','#604b59','#626958','#8a6740'][i%4],hi if i==2+seq else stroke,5)
            line((x+9,y+21),(x+47,y+21),low,2)
        line((96,918),(624,918),hi,4)
    elif slug=='react':
        box(150,782,420,133,bg,hi,14)
        text(202,803,'HOME','m',20,low);text(453,803,'AWAY','m',20,low)
        text(233,838,str(1+seq),'h',47,hi,'mt');text(485,838,'1','h',47,low,'mt')
        line((359,808),(359,892),stroke,3)
        for j in range(3):dot(340+j*20,879,3,hi if j==seq else stroke)
    elif slug=='docker':
        x=145+int(drift*8)
        box(x,804,367,94,'#684337',hi,18)
        box(x+200,817,111,49,bg,stroke,8)
        line((x+191,815),(x+320,815),hi,5)
        dot(x+78,898,21,bg);dot(x+302,898,21,bg);dot(x+78,898,9,hi);dot(x+302,898,9,hi)
        box(546,839,67,62,bg,hi,8);line((555,868),(604,868),hi,2)
    elif slug=='databricks':
        for i in range(3):
            x=112+i*181
            box(x,835,128,68,bg,hi if i==seq else stroke,11)
            box(x+13,818-i*7,101,18,card,low,5)
            line((x+28,868),(x+100,868),hi,4)
        line((98,915),(621,915),stroke,4)
    elif slug=='agentic_rag':
        box(119,795,213,122,bg,hi,10)
        text(143,814,'INCIDENT LOG','m',17,hi)
        for i in range(3):line((146,848+i*17),(302-i*20,848+i*17),low if i==seq else stroke,3)
        r=38+int(drift*2)
        d.ellipse((423-r,846-r,423+r,846+r),outline=hi,width=5)
        line((447,872),(485,903),hi,7)
        line((522,867),(543,888),low,4);line((542,888),(582,825),hi,5)
    elif slug=='python':
        for i in range(3):
            x=190+i*170; y=854+round(drift*2*(i==seq))
            d.ellipse((x-56,y-45,x+56,y+44),fill=bg,outline=hi if i==seq else low,width=3)
            d.ellipse((x-41,y-33,x+41,y+32),outline=stroke,width=2)
            for j in range(i+1):dot(x-18+17*j,y,7,hi)
        text(360,796,'ONE STEP FOR EVERY PLATE','m',17,low,'mt')
    elif slug=='git':
        for i in range(3):
            x=134+i*153; y=794+(10 if i!=seq else 0)
            box(x,y,126,103,bg,hi if seq==i else low,6)
            d.polygon([(x+12,y+64),(x+38,y+40),(x+64,y+61),(x+81,y+36),(x+113,y+65)],outline=hi,width=3)
            text(x+63,y+76,'0'+str(i+1),'m',17,low,'mt')
    elif slug=='sql':
        for i,x in enumerate((120,413)):
            box(x,797,185,120,bg,hi if i==seq%2 else low,8)
            text(x+92,811,'ORDERS' if i==0 else 'CUSTOMERS','m',17,hi,'mt')
            for j in range(3):line((x+20,847+j*17),(x+167-j*18,847+j*17),hi if j==seq else stroke,3)
        line((321,861),(394,861),hi,3);dot(321+(drift+1)*36,861,4,hi)
    elif slug=='mcp':
        box(105,807,512,101,bg,low,9)
        for i,x in enumerate((193,360,527)):
            col=hi if i==seq else low
            dot(x,846,21,col)
            dot(x,846,12,bg)
            line((x,865),(x,890+(4 if i==seq else 0)),col,7)
        line((115,914),(605,914),hi,4)
    elif slug=='js':
        box(115,787,153,134,bg,low,17)
        d.rounded_rectangle((139,806,244,902),15,outline=stroke,width=3)
        dot(191,853,30,hi);dot(191,853,22,bg);dot(191,853,14+1.5*drift,hi)
        line((287,853),(439,853),stroke,3)
        dot(290+140*((t*.58)%1),853,5,hi)
        d.arc((471,797,582,907),185,355,fill=hi,width=5)
        line((476,850),(476,881),hi,4);line((577,850),(577,881),hi,4)
        line((465,881),(588,881),low,4);dot(527,893,7,hi)
        if seq: d.arc((449,782,605,918),200,337,fill=stroke,width=3)
    elif slug=='html':
        box(105,788,227,128,bg,hi,10)
        for x in range(124,312,18):line((x,803),(x,904),stroke,1)
        for y in range(803,910,18):line((123,y),(312,y),stroke,1)
        d.rectangle((139,819,299,890),outline=hi,width=3)
        line((215,819),(215,868),hi,3);line((215,868),(299,868),hi,3)
        box(395,792,221,122,bg,low,9)
        d.polygon(((412,851),(505,801),(599,851)),outline=hi,width=4)
        line((431,853),(431,902),low,3);line((582,853),(582,902),low,3)
        line((431,902),(582,902),low,3)
        box(485+int(drift*5 if seq==2 else 0),857,43,45,card,hi,5)
    elif slug=='bash':
        box(105,846,511,48,bg,low,17)
        for x in range(121,612,26):dot(x,870,7,stroke)
        for i,x in enumerate((152,330,508)):
            box(x,801,68,48,card,hi if i==seq else low,7)
            for j in range(2):line((x+11,816+j*11),(x+55,816+j*11),hi,2)
        box(110+round(452*((t*.31)%1)),850,43,22,card,hi,5)
        line((105,908),(616,908),stroke,3)
    elif slug=='ts':
        for i,x in enumerate((116,289,462)):
            box(x,796+(4 if i!=seq else 0),135,117,bg,hi if i==seq else low,9)
            d.polygon(((x+25,820),(x+90,820),(x+112,840),(x+112,880),(x+25,880)),outline=hi if i==seq else low,width=3)
            dot(x+91,841,4,hi)
            line((x+37,853),(x+72,853),low,3);line((x+37,866),(x+79,866),low,3)
        if seq==2:line((542,882),(587,909),hi,4)
    elif slug=='java':
        box(137,786,446,132,bg,low,12)
        for y in range(811,884,16):line((158,y),(562,y),stroke,2)
        for i,x in enumerate((196,255,312,377,442,511)):
            y=856-(i%3)*13+round(drift*3*(i//2==seq))
            c=hi if i//2==seq else low
            d.ellipse((x-11,y-6,x+11,y+8),fill=c)
            line((x+9,y),(x+9,y-34),c,4)
        line((159,891),(562,891),stroke,2)
    else:
        box(115,813,247,89,bg,hi,16)
        box(138,798,68,16,card,hi,5)
        dot(281,856,38,hi);dot(281,856,30,bg);dot(281,856,20,low)
        for i,x in enumerate((420,484,548)):
            box(x,823-i*5,45,71+i*5,bg,hi if i==seq else stroke,9)
            line((x+5,839-i*5),(x+39,839-i*5),low,3)
            line((x+5,881),(x+39,881),low,3)
    for x,word in zip((133,360,586),labels): text(x,938,word,'m',17,low,'mt')
