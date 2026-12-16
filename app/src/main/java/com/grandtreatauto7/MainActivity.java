package com.grandtreatauto7;

import android.app.Activity;
import android.os.Bundle;
import android.opengl.GLSurfaceView;
import android.view.*;
import android.graphics.*;
import android.content.Context;
import android.os.SystemClock;

public class MainActivity extends Activity {
    GameRenderer renderer;
    Overlay overlay;
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().getDecorView().setSystemUiVisibility(5894 | 1024 | 512);
        android.widget.FrameLayout root=new android.widget.FrameLayout(this);
        GLSurfaceView gl=new GLSurfaceView(this);
        gl.setEGLContextClientVersion(2);
        renderer=new GameRenderer();
        gl.setRenderer(renderer);
        gl.setRenderMode(GLSurfaceView.RENDERMODE_CONTINUOUSLY);
        root.addView(gl);
        overlay=new Overlay(this);
        root.addView(overlay);
        overlay.setOnTouchListener((v,e)->handleTouch(e));
        setContentView(root);
    }
    boolean handleTouch(MotionEvent e) {
        float x=e.getX(), y=e.getY(), w=overlay.getWidth(), h=overlay.getHeight();
        if(overlay.introStage<2) {
            if(e.getAction()==MotionEvent.ACTION_UP && overlay.introStage==1) {
                overlay.introStage=2;
                overlay.invalidate();
            }
            return true;
        }
        if(renderer.gameOver) {
            if(e.getAction()==MotionEvent.ACTION_UP && x>w*0.30f && x<w*0.70f && y>h*0.55f) {
                renderer.restart(); overlay.invalidate();
            }
            return true;
        }
        if(e.getAction()==MotionEvent.ACTION_DOWN) {
            overlay.activePointer=e.getPointerId(0);
            overlay.startX=x; overlay.startY=y; overlay.lastX=x; overlay.lastY=y;
            if(x>w-190 && y<100) { renderer.firstPerson=!renderer.firstPerson; overlay.invalidate(); return true; }
            if(x>w-190 && y>h-105) { renderer.tryEnterVehicle(); overlay.invalidate(); return true; }
            if(x>w-125 && y>h*0.45f && y<h*0.72f) { renderer.jump(); return true; }
            return true;
        }
        if(e.getAction()==MotionEvent.ACTION_MOVE) {
            float dx=x-overlay.lastX, dy=y-overlay.lastY;
            if(overlay.startX < w*0.43f && overlay.startY>h*0.48f) {
                renderer.setJoystick((x-overlay.startX)/78f,(y-overlay.startY)/78f);
            } else {
                renderer.turn += dx*0.35f;
                renderer.pitch = Math.max(-12,Math.min(18,renderer.pitch+dy*0.12f));
            }
            overlay.lastX=x; overlay.lastY=y; overlay.invalidate(); return true;
        }
        if(e.getAction()==MotionEvent.ACTION_UP || e.getAction()==MotionEvent.ACTION_CANCEL) {
            renderer.setJoystick(0,0); overlay.invalidate(); return true;
        }
        return true;
    }
    class Overlay extends View {
        Paint p=new Paint(3); float startX,startY,lastX,lastY; int activePointer=-1;
        int introStage=0;
        long introStart=SystemClock.uptimeMillis();
        Overlay(Context c){super(c);setLayerType(View.LAYER_TYPE_SOFTWARE,null);}
        void rr(Canvas c,float l,float t,float r,float b,float rad,int col){p.setColor(col);c.drawRoundRect(l,t,r,b,rad,rad,p);}
        void centered(Canvas c,String s,float x,float y,float size,int color,Typeface face) {
            p.setColor(color);p.setTextSize(size);p.setTypeface(face);p.setTextAlign(Paint.Align.CENTER);c.drawText(s,x,y,p);p.setTextAlign(Paint.Align.LEFT);
        }
        void drawStudioLogo(Canvas c,float cx,float cy,float scale,int alpha) {
            int save=c.save();
            c.translate(cx,cy);c.scale(scale,scale);
            p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(5);p.setColor((alpha<<24)|0xffc99a48);c.drawCircle(0,0,48,p);
            p.setStrokeWidth(2);c.drawCircle(0,0,39,p);
            p.setStyle(Paint.Style.FILL);
            Path shield=new Path();shield.moveTo(0,-31);shield.lineTo(27,-15);shield.lineTo(22,17);shield.lineTo(0,32);shield.lineTo(-22,17);shield.lineTo(-27,-15);shield.close();
            p.setColor((alpha<<24)|0xffe7e2d6);c.drawPath(shield,p);
            p.setColor((alpha<<24)|0xff17202b);
            p.setTypeface(Typeface.create("sans-serif-black",Typeface.BOLD));p.setTextAlign(Paint.Align.CENTER);p.setTextSize(36);c.drawText("G",0,13,p);p.setTextAlign(Paint.Align.LEFT);
            c.restoreToCount(save);
        }
        protected void onDraw(Canvas c){
            float w=getWidth(),h=getHeight();
            if(introStage<2) {
                c.drawColor(Color.BLACK);
                if(introStage==0) {
                    float elapsed=(SystemClock.uptimeMillis()-introStart)/1000f;
                    float fade=Math.min(1f,elapsed/0.65f);
                    float scale=0.82f+0.18f*Math.min(1f,elapsed/1.1f);
                    int a=(int)(255*fade);
                    drawStudioLogo(c,w/2,h*.40f,scale,a);
                    centered(c,"GAUR GAMES",w/2,h*.40f+93,30,(a<<24)|0xfff0eee8,Typeface.create("sans-serif",Typeface.BOLD));
                    centered(c,"AN ORIGINAL GAME STUDIO",w/2,h*.40f+122,11,(a<<24)|0xffa6a6a6,Typeface.create("sans-serif",Typeface.NORMAL));
                    if(elapsed>2.7f){introStage=1;}
                    postInvalidateDelayed(32);
                } else {
                    drawStudioLogo(c,w/2,h*.29f,0.70f,255);
                    centered(c,"GRAND TREAT",w/2,h*.57f,42,0xfff3f0e8,Typeface.create("sans-serif-condensed",Typeface.BOLD));
                    centered(c,"AUTO VII",w/2,h*.68f,48,0xffd4a34e,Typeface.create("sans-serif-condensed",Typeface.BOLD));
                    centered(c,"TOUCH ANYWHERE TO START",w/2,h*.84f,15,0xffeeeeee,Typeface.create("sans-serif",Typeface.BOLD));
                    centered(c,"GAUR GAMES  •  2026",w/2,h*.93f,11,0xff777777,Typeface.create("sans-serif",Typeface.NORMAL));
                }
                return;
            }
            if(renderer.gameOver){
                c.drawColor(0xee080b10);
                centered(c,"WASTED",w/2,h*.38f,54,0xffe9e9e9,Typeface.create("sans-serif-condensed",Typeface.BOLD));
                centered(c,"MISSION FAILED",w/2,h*.45f,19,0xffe9e9e9,Typeface.DEFAULT);
                rr(c,w*.30f,h*.56f,w*.70f,h*.67f,18,0xffb51f35);
                centered(c,"RESTART",w/2,h*.63f,18,Color.WHITE,Typeface.DEFAULT_BOLD);return;
            }
            rr(c,20,18,315,91,16,0xa900101b);
            p.setColor(Color.WHITE);p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));p.setTextSize(21);c.drawText("GRAND TREAT AUTO 7",38,47,p);
            p.setTypeface(Typeface.DEFAULT);p.setTextSize(14);c.drawText("MISSION 01  •  Explore the city",38,73,p);
            rr(c,w-178,18,w-18,62,15,0xdd142333);
            p.setColor(Color.WHITE);p.setTextSize(13);c.drawText(renderer.firstPerson?"FIRST PERSON":"THIRD PERSON",w-166,45,p);
            rr(c,22,103,210,119,6,0xaa111111);rr(c,24,105,24+186*renderer.health/100f,117,5,0xffe44d58);
            p.setColor(Color.WHITE);p.setTextSize(12);c.drawText("HEALTH",24,137,p);
            p.setColor(0x884b9bc4);c.drawCircle(92,h-105,61,p);
            p.setColor(0xffd9f2ff);c.drawCircle(92+renderer.joyX*36,h-105+renderer.joyY*36,23,p);
            p.setColor(0x9950a5d8);c.drawCircle(w-92,h-108,43,p);
            p.setColor(Color.WHITE);p.setTextSize(14);p.setTextAlign(Paint.Align.CENTER);c.drawText("JUMP",w-92,h-103,p);
            rr(c,w-178,h-58,w-18,h-18,14,0xdd142333);
            p.setTextSize(12);c.drawText(renderer.inCar?"EXIT VEHICLE":"ENTER VEHICLE",w-98,h-32,p);
            p.setTextAlign(Paint.Align.LEFT);
            p.setColor(0xffe7e7e7);p.setTextSize(12);c.drawText("LEFT: MOVE     RIGHT: LOOK",w*.40f,h-22,p);
            if(renderer.messageFrames>0){p.setTextSize(17);p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));p.setTextAlign(Paint.Align.CENTER);c.drawText(renderer.message,w/2,65,p);p.setTextAlign(Paint.Align.LEFT);}
        }
    }
}
