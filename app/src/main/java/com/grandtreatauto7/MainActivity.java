package com.grandtreatauto7;

import android.app.Activity;
import android.os.Bundle;
import android.opengl.GLSurfaceView;
import android.view.*;
import android.graphics.*;
import android.content.Context;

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
        Overlay(Context c){super(c);setLayerType(View.LAYER_TYPE_SOFTWARE,null);}
        void rr(Canvas c,float l,float t,float r,float b,float rad,int col){p.setColor(col);c.drawRoundRect(l,t,r,b,rad,rad,p);}
        protected void onDraw(Canvas c){
            float w=getWidth(),h=getHeight();
            if(renderer.gameOver){
                c.drawColor(0xee080b10);
                p.setColor(0xffe9e9e9);p.setTypeface(Typeface.create("sans-serif-condensed",Typeface.BOLD));p.setTextAlign(Paint.Align.CENTER);p.setTextSize(54);
                c.drawText("WASTED",w/2,h*0.38f,p);
                p.setTextSize(19);p.setTypeface(Typeface.DEFAULT);c.drawText("MISSION FAILED",w/2,h*0.45f,p);
                rr(c,w*.30f,h*.56f,w*.70f,h*.67f,18,0xffb51f35);
                p.setColor(Color.WHITE);p.setTextSize(18);c.drawText("RESTART",w/2,h*.63f,p);p.setTextAlign(Paint.Align.LEFT);return;
            }
            rr(c,20,18,315,91,16,0xa900101b);
            p.setColor(Color.WHITE);p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));p.setTextSize(21);c.drawText("GRAND TREAT AUTO 7",38,47,p);
            p.setTypeface(Typeface.DEFAULT);p.setTextSize(14);c.drawText("MISSION 01  •  Explore the city",38,73,p);
            rr(c,w-178,18,w-18,62,15,0xdd142333);
            p.setColor(Color.WHITE);p.setTextSize(13);c.drawText(renderer.firstPerson?"FIRST PERSON":"THIRD PERSON",w-166,45,p);
            // Health bar
            rr(c,22,103,210,119,6,0xaa111111);rr(c,24,105,24+186*renderer.health/100f,117,5,0xffe44d58);
            p.setColor(Color.WHITE);p.setTextSize(12);c.drawText("HEALTH",24,137,p);
            // Joystick base and knob
            p.setColor(0x884b9bc4);c.drawCircle(92,h-105,61,p);
            p.setColor(0xffd9f2ff);c.drawCircle(92+renderer.joyX*36,h-105+renderer.joyY*36,23,p);
            // Action controls
            p.setColor(0x9950a5d8);c.drawCircle(w-92,h-108,43,p);
            p.setColor(Color.WHITE);p.setTextSize(14);p.setTextAlign(Paint.Align.CENTER);c.drawText("JUMP",w-92,h-103,p);
            rr(c,w-178,h-58,w-18,h-18,14,0xdd142333);
            p.setTextSize(12);c.drawText(renderer.inCar?"EXIT VEHICLE":"ENTER VEHICLE",w-98,h-32,p);
            p.setTextAlign(Paint.Align.LEFT);
            p.setColor(0xffe7e7e7);p.setTextSize(12);c.drawText("LEFT: MOVE     RIGHT: LOOK",w*.40f,h-22,p);
            if(renderer.messageFrames>0){p.setTextSize(17);p.setTypeface(Typeface.BOLD);p.setTextAlign(Paint.Align.CENTER);c.drawText(renderer.message,w/2,65,p);p.setTextAlign(Paint.Align.LEFT);}
        }
    }
}
