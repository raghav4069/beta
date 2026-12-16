package com.grandtreatauto7;

import android.app.Activity;
import android.os.Bundle;
import android.opengl.GLSurfaceView;
import android.view.*;
import android.widget.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.content.Context;
import android.view.MotionEvent;

public class MainActivity extends Activity {
    GameRenderer renderer;
    TextView hud;
    float downX, downY;
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().getDecorView().setSystemUiVisibility(5894 | 1024 | 512);
        FrameLayout root = new FrameLayout(this);
        GLSurfaceView gl = new GLSurfaceView(this);
        gl.setEGLContextClientVersion(2);
        renderer = new GameRenderer();
        gl.setRenderer(renderer);
        gl.setRenderMode(GLSurfaceView.RENDERMODE_CONTINUOUSLY);
        root.addView(gl);
        Overlay overlay = new Overlay(this);
        root.addView(overlay);
        overlay.setOnTouchListener((v,e)->{
            float x=e.getX(), y=e.getY();
            if(e.getAction()==MotionEvent.ACTION_DOWN){ downX=x; downY=y; return true; }
            if(e.getAction()==MotionEvent.ACTION_MOVE){
                float dx=x-downX, dy=y-downY;
                if(downX < getResources().getDisplayMetrics().widthPixels*0.48f) {
                    renderer.moveX += dx*0.012f; renderer.moveZ += dy*0.012f;
                } else { renderer.turn += dx*0.45f; renderer.moveZ += dy*0.006f; }
                downX=x; downY=y; return true;
            }
            if(e.getAction()==MotionEvent.ACTION_UP){
                float w=getResources().getDisplayMetrics().widthPixels;
                if(x>w-170 && y<150) renderer.firstPerson=!renderer.firstPerson;
                else if(x>w-190 && y>getResources().getDisplayMetrics().heightPixels-160) renderer.inCar=!renderer.inCar;
                return true;
            }
            return true;
        });
        setContentView(root);
    }
    class Overlay extends View {
        Paint p=new Paint(3);
        Overlay(Context c){super(c);setLayerType(View.LAYER_TYPE_SOFTWARE,null);}
        protected void onDraw(Canvas c){
            float w=getWidth(),h=getHeight();
            p.setColor(0x9908111d); c.drawRoundRect(24,20,310,95,18,18,p);
            p.setColor(Color.WHITE); p.setTextSize(23); p.setTypeface(Typeface.create("sans-serif",Typeface.BOLD));
            c.drawText("GRAND TREAT AUTO 7",42,51,p);
            p.setTextSize(15); p.setTypeface(Typeface.DEFAULT);
            c.drawText("MISSION 01  •  Explore the city",42,78,p);
            p.setColor(0xff46df91); c.drawCircle(w-72,70,28,p);
            p.setColor(Color.BLACK); p.setTextSize(12); c.drawText("GPS",w-88,75,p);
            p.setColor(0x884b9bc4); c.drawCircle(95,h-100,64,p);
            p.setColor(0xffd9f2ff); c.drawCircle(95,h-100,23,p);
            p.setColor(0x9950a5d8); c.drawCircle(w-100,h-105,47,p);
            p.setColor(Color.WHITE); p.setTextSize(16); c.drawText("DRIVE",w-128,h-100,p);
            c.drawText("MOVE",62,h-18,p);
            p.setColor(0xdd142333); c.drawRoundRect(w-165,20,w-18,62,16,16,p);
            p.setColor(Color.WHITE); p.setTextSize(14); c.drawText(renderer.firstPerson?"FIRST PERSON":"THIRD PERSON",w-155,47,p);
            p.setColor(0xdd142333); c.drawRoundRect(w-165,h-66,w-18,h-20,16,16,p);
            p.setColor(Color.WHITE); c.drawText(renderer.inCar?"EXIT VEHICLE":"ENTER VEHICLE",w-155,h-37,p);
        }
    }
}
