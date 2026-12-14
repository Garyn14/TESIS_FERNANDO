import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
plt.rcParams.update({'font.family':'Inter','font.size':13})
V='#1E5E22'; VC='#A5D6A7'; R='#D84315'; G='#90A4AE'
def base(ax):
    for s in ('top','right'): ax.spines[s].set_visible(False)
    ax.spines['left'].set_color('#cccccc'); ax.spines['bottom'].set_color('#cccccc')
    ax.yaxis.grid(True,ls=':',color='#bbbbbb'); ax.set_axisbelow(True)
# Velocidad
pts=[24,23,47,27,16,32,16,21]; dur=['2 sem','2 sem','4 sem','2 sem','2 sem','2 sem','2 sem','15 días']
prom=sum(pts)/len(pts)
fig,ax=plt.subplots(figsize=(12.8,6.2),dpi=200); base(ax)
x=range(8); w=0.36
b1=ax.bar([i-w/2 for i in x],pts,w,color=VC,edgecolor='#2E7D32',label='Puntos comprometidos')
b2=ax.bar([i+w/2 for i in x],pts,w,color=V,edgecolor=V,label='Puntos completados')
for i,p in enumerate(pts): ax.text(i+w/2,p+1,str(p),ha='center',color=V,fontsize=13)
ln=ax.axhline(prom,color=R,ls='--',lw=2.5,label=f'Velocidad promedio ({prom:.1f} pts/sprint)')
ax.set_xticks(list(x)); ax.set_xticklabels([f'Sprint {i+1}\n({d})' for i,d in enumerate(dur)],fontsize=13)
ax.set_ylim(0,56); ax.set_ylabel('Puntos de Historia (Story Points)',fontsize=15,color='#333')
ax.set_title(f'Velocidad del Equipo Scrum por Sprint (Total: {sum(pts)} puntos)',color=V,fontsize=19,pad=18)
ax.legend([ln,b1,b2],[ln.get_label(),b1.get_label(),b2.get_label()],loc='upper right',fontsize=14,framealpha=1,edgecolor='#dddddd')
fig.tight_layout(); fig.savefig('velocidad.png'); plt.close(fig)
# Burndown
base_ini=169; emerg=37; total=base_ini+emerg
real=[169]; 
for p in pts[:6]: real.append(real[-1]-p)
real+= [emerg, emerg-16, emerg-16-21]
paso=total/8; ideal=[total-paso*k for k in range(7)]; ideal+= [ideal[-1], ideal[-1]-paso, 0]
etq=['Inicio\n(S0)','Fin S1','Fin S2','Fin S3','Fin S4','Fin S5','Fin S6\n(Base)','Inicio S7\n(+37 pts)','Fin S7','Fin S8']
fig,ax=plt.subplots(figsize=(12.8,6.2),dpi=200); base(ax)
x=range(len(real))
ax.plot(x,ideal,'--o',color=G,lw=2.5,ms=7,label=f'Tendencia ideal (alcance total: {total} pts)')
ax.plot(x,real,'-s',color=V,lw=4,ms=11,label='Trabajo pendiente real (Story Points)')
for i,v in enumerate(real):
    dy=-14 if i==7 else 9
    ax.text(i,v+dy,str(v),ha='center',color=V,fontsize=13)
ax.annotate('Incorporación de\n+37 pts emergentes\n(Sprint Review S6)',xy=(7,40),xytext=(5.2,95),color=R,fontsize=13,
            bbox=dict(boxstyle='round,pad=0.3',fc='#FFF3E0',ec=R),arrowprops=dict(arrowstyle='->',color=R,lw=2))
ax.set_xticks(list(x)); ax.set_xticklabels(etq,fontsize=12)
ax.set_ylim(-12,228); ax.set_ylabel('Puntos de Historia Pendientes',fontsize=15,color='#333')
ax.set_title('Release Burndown Chart — Evolución del Product Backlog',color=V,fontsize=19,pad=18)
ax.legend(loc='upper right',fontsize=14,framealpha=1,edgecolor='#dddddd')
fig.tight_layout(); fig.savefig('burndown.png'); plt.close(fig)
print(real, [round(i,1) for i in ideal], round(prom,2))
