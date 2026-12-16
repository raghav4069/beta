package com.grandtreatauto7;

import android.opengl.GLES20;
import android.opengl.GLSurfaceView;
import android.opengl.Matrix;
import java.nio.*;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;

public class GameRenderer implements GLSurfaceView.Renderer {
    volatile float moveX=0,moveZ=0,turn=0,pitch=0,joyX=0,joyY=0;
    volatile boolean firstPerson=false,inCar=false,gameOver=false;
    volatile float health=100;
    volatile int messageFrames=0;
    volatile String message="";
    float[] projection=new float[16],view=new float[16],model=new float[16],mvp=new float[16];
    int program,pos,matrix,color;
    FloatBuffer vertices;
    long lastTime=System.nanoTime();
    float jumpTimer=0;
    final float[] cube={
      -1,-1,-1,1,-1,-1,1,1,-1,-1,-1,-1,1,1,-1,-1,1,-1,
      -1,-1,1,1,1,1,1,-1,1,-1,-1,1,-1,1,1,1,1,1,
      -1,-1,-1,-1,1,-1,-1,1,1,-1,-1,-1,-1,1,1,-1,-1,1,
      1,-1,-1,1,-1,1,1,1,1,1,-1,-1,1,1,1,1,1,-1,
      -1,1,-1,1,1,-1,1,1,1,-1,1,-1,1,1,1,-1,1,1,
      -1,-1,-1,-1,-1,1,1,-1,1,-1,-1,-1,1,-1,1,1,-1,-1
    };
    public void setJoystick(float x,float y){joyX=Math.max(-1,Math.min(1,x));joyY=Math.max(-1,Math.min(1,y));}
    public void jump(){jumpTimer=.45f;}
    public void tryEnterVehicle(){
        if(Math.hypot(moveX-3,moveZ-2)<3.4f){inCar=!inCar;notifyMessage(inCar?"VEHICLE ENTERED":"VEHICLE EXITED");}
        else notifyMessage("MOVE CLOSER TO THE CAR");
    }
    void notifyMessage(String s){message=s;messageFrames=150;}
    public void restart(){moveX=0;moveZ=0;health=100;gameOver=false;inCar=false;joyX=0;joyY=0;notifyMessage("MISSION 01  •  EXPLORE THE CITY");}
    public void onSurfaceCreated(GL10 gl,EGLConfig cfg){
        GLES20.glClearColor(.47f,.69f,.84f,1);GLES20.glEnable(GLES20.GL_DEPTH_TEST);
        String vs="attribute vec4 aPosition; uniform mat4 uMVP; void main(){gl_Position=uMVP*aPosition;}";
        String fs="precision mediump float; uniform vec4 uColor; void main(){gl_FragColor=uColor;}";
        int v=shader(GLES20.GL_VERTEX_SHADER,vs),f=shader(GLES20.GL_FRAGMENT_SHADER,fs);
        program=GLES20.glCreateProgram();GLES20.glAttachShader(program,v);GLES20.glAttachShader(program,f);GLES20.glLinkProgram(program);
        pos=GLES20.glGetAttribLocation(program,"aPosition");matrix=GLES20.glGetUniformLocation(program,"uMVP");color=GLES20.glGetUniformLocation(program,"uColor");
        ByteBuffer bb=ByteBuffer.allocateDirect(cube.length*4).order(ByteOrder.nativeOrder());vertices=bb.asFloatBuffer();vertices.put(cube).position(0);
    }
    int shader(int type,String src){int s=GLES20.glCreateShader(type);GLES20.glShaderSource(s,src);GLES20.glCompileShader(s);return s;}
    public void onSurfaceChanged(GL10 gl,int w,int h){GLES20.glViewport(0,0,w,h);Matrix.perspectiveM(projection,0,66,(float)w/Math.max(1,h),.1f,240f);}
    public void onDrawFrame(GL10 gl){
        long now=System.nanoTime();float dt=Math.min(.05f,(now-lastTime)/1e9f);lastTime=now;
        if(!gameOver){
            float speed=inCar?8.5f:4.0f;
            float angle=(float)Math.toRadians(turn);
            float forward=-joyY*speed*dt,side=joyX*speed*dt;
            float nx=moveX+(float)Math.cos(angle)*side+(float)Math.sin(angle)*forward;
            float nz=moveZ-(float)Math.sin(angle)*side+(float)Math.cos(angle)*forward;
            if(!blocked(nx,nz)){moveX=nx;moveZ=nz;} else {health=Math.max(0,health-2.0f);notifyMessage("COLLISION");}
            if(jumpTimer>0)jumpTimer-=dt;
            if(messageFrames>0)messageFrames--;
            // Simple pedestrian contact collision and health feedback.
            for(int i=0;i<8;i++){float[] n=ped(i);if(Math.hypot(moveX-n[0],moveZ-n[1])<.65f){health=Math.max(0,health-.015f);}}
            if(health<=0){gameOver=true;joyX=0;joyY=0;}
        }
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT|GLES20.GL_DEPTH_BUFFER_BIT);
        float px=moveX,pz=moveZ,ang=(float)Math.toRadians(turn);
        float back=firstPerson?0:7.2f;
        float camX=px-(float)Math.sin(ang)*back,camY=firstPerson?1.55f:5.4f,camZ=pz+(float)Math.cos(ang)*back;
        float lookX=px+(float)Math.sin(ang)*12,lookZ=pz-(float)Math.cos(ang)*12;
        Matrix.setLookAtM(view,0,camX,camY,camZ,lookX,.8f,lookZ,0,1,0);
        GLES20.glUseProgram(program);GLES20.glEnableVertexAttribArray(pos);GLES20.glVertexAttribPointer(pos,3,GLES20.GL_FLOAT,false,0,vertices);
        // Asphalt ground, sidewalks and a clear city street grid.
        draw(0,-.32f,0,90,.15f,90,.22f,.25f,.27f,1);
        for(int k=-8;k<=8;k++){
            draw(k*10f,-.12f,0,2.8f,.025f,90,.12f,.13f,.14f,1);
            draw(0,-.115f,k*10f,90,.025f,2.8f,.12f,.13f,.14f,1);
            draw(k*10f,-.04f,0,3.5f,.05f,90,.55f,.53f,.48f,1);
            draw(0,-.04f,k*10f,90,.05f,3.5f,.55f,.53f,.48f,1);
        }
        // Buildings arranged on blocks, with lit window bands and roof details.
        for(int x=-7;x<=7;x++)for(int z=-7;z<=7;z++){
            if(Math.abs(x)%2==0 && Math.abs(z)%2==0){
                float bx=x*10f+5,bz=z*10f+5;
                float height=5.5f+((x*x+z*z)%5)*2.1f;
                float r=.35f+((x+z+30)%4)*.07f;
                draw(bx,height/2,bz,3.7f,height/2,3.7f,r,.43f,.48f,1);
                draw(bx,height+.12f,bz,3.9f,.12f,3.9f,.20f,.23f,.27f,1);
                for(int floor=1;floor<=(int)(height/2.5f);floor++)
                    draw(bx,height-floor*2.0f,bz-3.76f,2.8f,.055f,.035f,.82f,.76f,.48f,1);
            }
        }
        // Player character: head, torso, arms and legs; simple articulated low-poly stand-in.
        if(inCar){draw(px,.52f,pz,1.15f,.5f,2.0f,.82f,.12f,.09f,1);draw(px,.98f,pz, .52f,.18f,.62f,.12f,.13f,.15f,1);}
        else drawHuman(px,pz,.92f,.82f,.28f,.18f,.92f,.70f,.52f);
        // Pedestrians in the nearby neighbourhood.
        for(int i=0;i<8;i++){float[] n=ped(i);drawHuman(n[0],n[1],.88f,.72f,.22f,.16f,.22f+.08f*(i%4),.42f,.66f);}
        // Parked cars with wheels represented as dark side blocks.
        for(int i=0;i<5;i++){float cx=-18+i*9,cz=13+(i%2)*3;draw(cx,.48f,cz,1.0f,.42f,1.8f,.12f,.42f,.78f,1);draw(cx-1,.24f,cz, .18f,.24f,.48f,.06f,.06f,.07f,1);draw(cx+1,.24f,cz,.18f,.24f,.48f,.06f,.06f,.07f,1);}
        GLES20.glDisableVertexAttribArray(pos);
    }
    float[] ped(int i){return new float[]{-13+(i%4)*8, -15+(i/4)*9};}
    boolean blocked(float x,float z){
        // AABB collision against the building footprints; roads remain open.
        for(int bx=-7;bx<=7;bx++)for(int bz=-7;bz<=7;bz++)if(Math.abs(bx)%2==0&&Math.abs(bz)%2==0){
            float cx=bx*10f+5,cz=bz*10f+5;
            if(Math.abs(x-cx)<4.25f&&Math.abs(z-cz)<4.25f)return true;
        }
        return Math.abs(x)>82||Math.abs(z)>82;
    }
    void drawHuman(float x,float z,float height,float torso,float arm,float leg,float r,float g,float b){
        draw(x,height*.48f,z,.20f,torso*.45f,.16f,r,g,b,1);
        draw(x,height*.92f,z,.17f,.17f,.17f,.72f,.55f,.43f,1);
        draw(x-.28f,height*.52f,z,arm,.10f,.11f,r*.8f,g*.8f,b*.8f,1);
        draw(x+.28f,height*.52f,z,arm,.10f,.11f,r*.8f,g*.8f,b*.8f,1);
        draw(x-.12f,height*.16f,z,leg,.20f,.13f,.12f,.14f,.18f,1);
        draw(x+.12f,height*.16f,z,leg,.20f,.13f,.13f,.15f,.19f,1);
    }
    void draw(float x,float y,float z,float sx,float sy,float sz,float r,float g,float b,float a){
        Matrix.setIdentityM(model,0);Matrix.translateM(model,0,x,y,z);Matrix.scaleM(model,0,sx,sy,sz);
        Matrix.multiplyMM(mvp,0,view,0,model,0);float[] out=new float[16];Matrix.multiplyMM(out,0,projection,0,mvp,0);
        GLES20.glUniformMatrix4fv(matrix,1,false,out,0);GLES20.glUniform4f(color,r,g,b,a);GLES20.glDrawArrays(GLES20.GL_TRIANGLES,0,36);
    }
}
