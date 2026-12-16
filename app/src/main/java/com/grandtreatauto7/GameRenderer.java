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
    float[] projection=new float[16],view=new float[16],model=new float[16],mvp=new float[16],tempMvp=new float[16];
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
            // Resolve movement on each axis separately so the player can slide
            // along walls instead of sticking at corners. Substeps prevent tunnelling.
            float steps=Math.max(1f,(float)Math.ceil(Math.max(Math.abs(nx-moveX),Math.abs(nz-moveZ))/.35f));
            float sx=(nx-moveX)/steps, sz=(nz-moveZ)/steps;
            boolean collided=false;
            for(int step=0;step<(int)steps;step++){
                if(!blocked(moveX+sx,moveZ)) moveX+=sx; else collided=true;
                if(!blocked(moveX,moveZ+sz)) moveZ+=sz; else collided=true;
            }
            if(collided && messageFrames<=0) notifyMessage("OBSTACLE");
            if(jumpTimer>0)jumpTimer-=dt;
            if(messageFrames>0)messageFrames--;
            if(health<=0){gameOver=true;joyX=0;joyY=0;}
        }
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT|GLES20.GL_DEPTH_BUFFER_BIT);
        float px=moveX,pz=moveZ,ang=(float)Math.toRadians(turn);
        float back=firstPerson?0:7.2f;
        float camX=px-(float)Math.sin(ang)*back,camY=firstPerson?1.55f:5.4f,camZ=pz+(float)Math.cos(ang)*back;
        float lookX=px+(float)Math.sin(ang)*12,lookZ=pz-(float)Math.cos(ang)*12;
        float lookY=(firstPerson?1.55f:.8f)+pitch*.08f;
        Matrix.setLookAtM(view,0,camX,camY,camZ,lookX,lookY,lookZ,0,1,0);
        GLES20.glUseProgram(program);GLES20.glEnableVertexAttribArray(pos);GLES20.glVertexAttribPointer(pos,3,GLES20.GL_FLOAT,false,0,vertices);
        // Expanded original downtown street grid: broad asphalt avenues, curbs,
        // sidewalks, lane dividers, stop bars and crosswalks.
        draw(0,-.38f,0,100,.18f,100,.22f,.25f,.27f,1);
        for(int k=-5;k<=5;k++){
            float road=k*20f;
            draw(road,-.13f,0,4.4f,.035f,100,.105f,.115f,.125f,1);
            draw(0,-.13f,road,100,.035f,4.4f,.105f,.115f,.125f,1);
            for(int side=-1;side<=1;side+=2){
                draw(road+side*5.25f,-.045f,0,1.0f,.07f,100,.57f,.55f,.49f,1);
                draw(0,-.045f,road+side*5.25f,100,.07f,1.0f,.57f,.55f,.49f,1);
                draw(road+side*4.35f,-.075f,0,.10f,.018f,100,.82f,.82f,.76f,1);
                draw(0,-.075f,road+side*4.35f,100,.018f,.10f,.82f,.82f,.76f,1);
            }
            // Broken centre lines and short crosswalk bars at each junction.
            for(int m=-9;m<=9;m+=2){
                float d=m*5f;
                draw(road,-.075f,d,.075f,.018f,1.65f,.91f,.76f,.28f,1);
                draw(d,-.075f,road,1.65f,.018f,.075f,.91f,.76f,.28f,1);
            }
            for(int q=-3;q<=3;q++){
                float off=q*.48f;
                draw(road+off,-.07f,road-5.8f,.16f,.02f,1.0f,.91f,.91f,.87f,1);
                draw(road-5.8f,-.07f,road+off,1.0f,.02f,.16f,.91f,.91f,.87f,1);
            }
        }
        // Mixed-use city blocks: varied towers, mid-rise offices and low commercial buildings.
        for(int x=-4;x<=4;x++)for(int z=-4;z<=4;z++){
            float bx=x*20f+10,bz=z*20f+10;
            int seed=Math.abs(x*17+z*31);
            float width=5.4f+(seed%3)*1.2f;
            float depth=5.4f+((seed/3)%3)*1.2f;
            float height=6.5f+(seed%7)*2.7f;
            float r=.30f+(seed%5)*.055f;
            draw(bx,height/2,bz,width,height/2,depth,r,.40f,.46f,1);
            draw(bx,height+.14f,bz,width+.18f,.14f,depth+.18f,.18f,.21f,.25f,1);
            // Recessed-looking window strips on two street-facing sides.
            for(int floor=1;floor<=(int)(height/2.6f);floor++){
                float wy=height-floor*2.15f;
                draw(bx,wy,bz-depth-.012f,width*.72f,.12f,.035f,.19f,.36f,.48f,1);
                draw(bx+width+.012f,wy,bz, .035f,.12f,depth*.72f,.18f,.34f,.45f,1);
            }
            // Rooftop service rooms and HVAC blocks.
            draw(bx-width*.42f,height+.42f,bz-depth*.35f,.72f,.30f,.62f,.32f,.35f,.38f,1);
        }
        drawStreetFurniture();
        // Player vehicle is a visible, collidable sedan parked beside the spawn road.
        if(!inCar){draw(3.0f,.50f,2.0f,1.05f,.43f,1.85f,.12f,.38f,.78f,1);draw(3.0f,.91f,2.0f,.68f,.20f,.82f,.12f,.17f,.22f,1);}
        // Player character: hide the body in first-person to avoid clipping through the camera.
        if(inCar){draw(px,.52f,pz,1.15f,.5f,2.0f,.82f,.12f,.09f,1);draw(px,.98f,pz,.52f,.18f,.62f,.12f,.13f,.15f,1);}
        else if(!firstPerson) drawHuman(px,pz,.92f,.82f,.28f,.18f,.92f,.70f,.52f);
        // Pedestrians in the nearby neighbourhood.
        for(int i=0;i<8;i++){float[] n=ped(i);drawHuman(n[0],n[1],.88f,.72f,.22f,.16f,.22f+.08f*(i%4),.42f,.66f);}
        // Parked cars with wheels represented as dark side blocks.
        for(int i=0;i<8;i++){float cx=-28+i*8,cz=12+(i%2)*2.6f;draw(cx,.48f,cz,1.0f,.42f,1.8f,.12f,.42f,.78f,1);draw(cx-1,.24f,cz,.18f,.24f,.48f,.06f,.06f,.07f,1);draw(cx+1,.24f,cz,.18f,.24f,.48f,.06f,.06f,.07f,1);}
        GLES20.glDisableVertexAttribArray(pos);
    }
    float[] ped(int i){return new float[]{-13+(i%4)*8, -15+(i/4)*9};}
    boolean circleAabb(float x,float z,float cx,float cz,float halfX,float halfZ,float radius){
        float qx=Math.max(cx-halfX,Math.min(x,cx+halfX));
        float qz=Math.max(cz-halfZ,Math.min(z,cz+halfZ));
        float dx=x-qx,dz=z-qz;
        return dx*dx+dz*dz<radius*radius;
    }
    boolean blocked(float x,float z){
        final float radius=inCar?.62f:.38f;
        // Solid building footprints use the same dimensions as the rendered meshes.
        for(int bx=-4;bx<=4;bx++)for(int bz=-4;bz<=4;bz++){
            int seed=Math.abs(bx*17+bz*31);
            float cx=bx*20f+10,cz=bz*20f+10;
            float halfW=5.4f+(seed%3)*1.2f;
            float halfD=5.4f+((seed/3)%3)*1.2f;
            if(circleAabb(x,z,cx,cz,halfW,halfD,radius))return true;
        }
        // The player's parked sedan is an obstacle only while on foot.
        if(!inCar && circleAabb(x,z,3.0f,2.0f,1.05f,1.85f,radius+.12f))return true;
        // Parked traffic along the avenue.
        for(int i=0;i<8;i++){
            float cx=-28+i*8,cz=12+(i%2)*2.6f;
            if(circleAabb(x,z,cx,cz,1.0f,1.8f,radius+.18f))return true;
        }
        // Pedestrian capsules approximated by circular footprints.
        for(int i=0;i<8;i++){float[] n=ped(i);if(Math.hypot(x-n[0],z-n[1])<radius+.38f)return true;}
        // Streetlight poles and tree trunks; leave the sidewalk edge traversable.
        for(int k=-4;k<=4;k++){
            float p=k*20f;
            for(int side=-1;side<=1;side+=2){
                float sx=p+side*6.4f;
                if(Math.hypot(x-sx,z-4.8f)<radius+.16f)return true;
                if(Math.hypot(x-sx,z+5.1f)<radius+.16f)return true;
            }
        }
        for(int k=-4;k<=4;k+=2){
            float tx=k*20f+6.8f,tz=k*20f+6.8f;
            if(Math.hypot(x-tx,z-tz)<radius+.28f)return true;
        }
        return Math.abs(x)>102||Math.abs(z)>102;
    }

    void drawStreetFurniture(){
        // Repeating streetlights, traffic signal poles and small roadside trees.
        for(int k=-4;k<=4;k++){
            float p=k*20f;
            for(int side=-1;side<=1;side+=2){
                float sx=p+side*6.4f;
                draw(sx,2.35f,4.8f, .075f,2.35f,.075f,.16f,.17f,.18f,1);
                draw(sx,4.65f,4.05f,.72f,.075f,.075f,.88f,.82f,.62f,1);
                draw(sx,2.0f,-5.1f,.10f,2.0f,.10f,.19f,.20f,.21f,1);
                draw(sx,4.05f,-5.1f,.32f,.38f,.25f,.12f,.16f,.18f,1);
                draw(sx,4.05f,-5.1f,.12f,.12f,.12f,.75f,.12f,.10f,1);
            }
        }
        // Park trees on selected corners; trunks and simple leafy crowns.
        for(int k=-4;k<=4;k+=2){
            float tx=k*20f+6.8f,tz=k*20f+6.8f;
            draw(tx,.85f,tz,.16f,.85f,.16f,.31f,.20f,.11f,1);
            draw(tx,2.05f,tz,.95f,1.05f,.95f,.13f,.34f,.20f,1);
        }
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
        Matrix.multiplyMM(mvp,0,view,0,model,0);Matrix.multiplyMM(tempMvp,0,projection,0,mvp,0);
        GLES20.glUniformMatrix4fv(matrix,1,false,tempMvp,0);GLES20.glUniform4f(color,r,g,b,a);GLES20.glDrawArrays(GLES20.GL_TRIANGLES,0,36);
    }
}
